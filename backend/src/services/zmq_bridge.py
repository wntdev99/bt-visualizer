"""
ZMQ Bridge: connects to BT.CPP Groot2Publisher and bridges to WebSocket clients.
"""
import asyncio
import zmq
import zmq.asyncio

from protocol.groot2_protocol import (
    RequestType, serialize_request_header, deserialize_reply_header,
    decode_status_buffer,
)
from config import settings
from services.bt_monitor_backend import BTMonitorBackend


class ZmqBridge(BTMonitorBackend):
    def __init__(self):
        self.ctx = zmq.asyncio.Context()
        self.req_socket: zmq.asyncio.Socket | None = None
        self.sub_socket: zmq.asyncio.Socket | None = None
        self._connected = False
        self._host = settings.zmq_host
        self._server_port = settings.zmq_server_port
        self._pub_port = settings.zmq_publisher_port
        # Lock to serialize REQ socket access (REQ sockets enforce strict send/recv alternation)
        self._req_lock = asyncio.Lock()

    async def connect(self, host: str | None = None,
                      server_port: int | None = None,
                      publisher_port: int | None = None):
        self._host = host or self._host
        self._server_port = server_port or self._server_port
        self._pub_port = publisher_port or self._pub_port

        # REQ socket for request/reply
        self.req_socket = self.ctx.socket(zmq.REQ)
        self.req_socket.setsockopt(zmq.RCVTIMEO, 3000)
        self.req_socket.setsockopt(zmq.SNDTIMEO, 1000)
        self.req_socket.setsockopt(zmq.LINGER, 0)
        self.req_socket.connect(f"tcp://{self._host}:{self._server_port}")

        # SUB socket for breakpoint notifications
        self.sub_socket = self.ctx.socket(zmq.SUB)
        self.sub_socket.setsockopt(zmq.SUBSCRIBE, b"")
        self.sub_socket.setsockopt(zmq.RCVTIMEO, 100)
        self.sub_socket.connect(f"tcp://{self._host}:{self._pub_port}")

        self._connected = True

    async def disconnect(self):
        if self.req_socket:
            self.req_socket.close()
            self.req_socket = None
        if self.sub_socket:
            self.sub_socket.close()
            self.sub_socket = None
        self._connected = False

    @property
    def connected(self) -> bool:
        return self._connected

    async def _send_request(self, request_type: RequestType,
                            extra_data: bytes = b"") -> bytes:
        if not self.req_socket:
            raise ConnectionError("Not connected")

        async with self._req_lock:
            header = serialize_request_header(request_type)
            msg = header + extra_data
            await self.req_socket.send(msg)
            reply = await self.req_socket.recv()
            return reply

    async def get_full_tree(self) -> str:
        """Request full tree XML from BT.CPP executor."""
        reply = await self._send_request(RequestType.FULLTREE)
        # Reply: 22-byte header + XML string
        _proto, _type, _uid, _tree_id = deserialize_reply_header(reply)
        xml_str = reply[22:].decode('utf-8')
        return xml_str

    async def get_status(self) -> dict[int, tuple[str, str | None]]:
        """Request current node statuses."""
        reply = await self._send_request(RequestType.STATUS)
        _proto, _type, _uid, _tree_id = deserialize_reply_header(reply)
        return decode_status_buffer(reply[22:])

    async def get_blackboard(self, bb_name: str = "") -> dict:
        """Request blackboard content."""
        extra = bb_name.encode('utf-8') if bb_name else b""
        reply = await self._send_request(RequestType.BLACKBOARD, extra)
        _proto, _type, _uid, _tree_id = deserialize_reply_header(reply)
        import json
        return json.loads(reply[22:].decode('utf-8'))

    async def insert_hook(self, hook_json: str):
        """Insert a hook (breakpoint or replacement)."""
        await self._send_request(RequestType.HOOK_INSERT,
                                 hook_json.encode('utf-8'))

    async def remove_hook(self, hook_json: str):
        """Remove a hook."""
        await self._send_request(RequestType.HOOK_REMOVE,
                                 hook_json.encode('utf-8'))

    async def unlock_breakpoint(self, unlock_json: str):
        """Unlock a reached breakpoint."""
        await self._send_request(RequestType.BREAKPOINT_UNLOCK,
                                 unlock_json.encode('utf-8'))

    async def get_hooks_dump(self) -> str:
        """Get all registered hooks."""
        reply = await self._send_request(RequestType.HOOKS_DUMP)
        return reply[22:].decode('utf-8')

    async def remove_all_hooks(self):
        await self._send_request(RequestType.REMOVE_ALL_HOOKS)

    async def toggle_recording(self, enable: bool) -> int:
        """Toggle transition recording. Returns timestamp."""
        extra = b'\x01' if enable else b'\x00'
        reply = await self._send_request(RequestType.TOGGLE_RECORDING, extra)
        import struct
        return struct.unpack('<Q', reply[22:30])[0] if len(reply) >= 30 else 0

    async def get_transitions(self) -> bytes:
        """Get recorded transitions (raw binary)."""
        reply = await self._send_request(RequestType.GET_TRANSITIONS)
        return reply[22:]

    async def poll_breakpoint_notification(self) -> bytes | None:
        """Poll SUB socket for breakpoint notifications (non-blocking)."""
        if not self.sub_socket:
            return None
        try:
            msg = await self.sub_socket.recv(zmq.NOBLOCK)
            return msg
        except zmq.Again:
            return None

    @property
    def supports_hooks(self) -> bool:
        return True

    @property
    def supports_recording(self) -> bool:
        return True
