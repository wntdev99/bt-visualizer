"""
Groot2 Protocol implementation based on groot2_protocol.h from BehaviorTree.CPP v4.
Protocol ID: 2
"""
import struct
import json
import random
from enum import IntEnum

PROTOCOL_ID = 2


class RequestType(IntEnum):
    FULLTREE = ord('T')           # 0x54
    STATUS = ord('S')             # 0x53
    BLACKBOARD = ord('B')         # 0x42
    HOOK_INSERT = ord('I')        # 0x49
    HOOK_REMOVE = ord('R')        # 0x52
    BREAKPOINT_REACHED = ord('N') # 0x4E (PUB only)
    BREAKPOINT_UNLOCK = ord('U')  # 0x55
    HOOKS_DUMP = ord('D')         # 0x44
    REMOVE_ALL_HOOKS = ord('A')   # 0x41
    DISABLE_ALL_HOOKS = ord('X')  # 0x58
    TOGGLE_RECORDING = ord('r')   # 0x72
    GET_TRANSITIONS = ord('t')    # 0x74


class HookMode(IntEnum):
    BREAKPOINT = 0
    REPLACE = 1


class HookPosition(IntEnum):
    PRE = 0
    POST = 1


class NodeStatus(IntEnum):
    IDLE = 0
    RUNNING = 1
    SUCCESS = 2
    FAILURE = 3


def serialize_request_header(request_type: RequestType) -> bytes:
    """Serialize a 6-byte request header: protocol(1) + type(1) + unique_id(4)"""
    unique_id = random.randint(0, 0xFFFFFFFF)
    return struct.pack('<BBL', PROTOCOL_ID, int(request_type), unique_id)


def deserialize_reply_header(data: bytes) -> tuple[int, int, int, bytes]:
    """
    Deserialize reply header (22 bytes):
    protocol(1) + type(1) + unique_id(4) + tree_id(16 UUID)
    Returns: (protocol, request_type, unique_id, tree_id_bytes)
    """
    if len(data) < 22:
        raise ValueError(f"Reply header too short: {len(data)} bytes, expected >= 22")
    protocol, req_type, unique_id = struct.unpack('<BBL', data[:6])
    tree_id = data[6:22]
    return protocol, req_type, unique_id, tree_id


def decode_status_buffer(data: bytes) -> dict[int, tuple[str, str | None]]:
    """
    Decode status buffer: 3 bytes per node (uint16 UID + uint8 status).
    If status >= 10, node is IDLE with previous_status = status - 10.
    Returns: {uid: (current_status_name, previous_status_name_or_None)}
    """
    result = {}
    status_names = {0: 'IDLE', 1: 'RUNNING', 2: 'SUCCESS', 3: 'FAILURE'}

    for i in range(0, len(data), 3):
        if i + 3 > len(data):
            break
        uid = struct.unpack('<H', data[i:i + 2])[0]
        raw = data[i + 2]
        if raw >= 10:
            prev = status_names.get(raw - 10, 'IDLE')
            result[uid] = ('IDLE', prev)
        else:
            result[uid] = (status_names.get(raw, 'IDLE'), None)

    return result


def decode_transitions(data: bytes) -> list[tuple[int, int, int]]:
    """
    Decode transition records: 9 bytes each.
    6 bytes timestamp (relative, microseconds) + 2 bytes node_uid + 1 byte status
    Returns: [(timestamp_us, uid, status), ...]
    """
    transitions = []
    for i in range(0, len(data), 9):
        if i + 9 > len(data):
            break
        ts_bytes = data[i:i + 6]
        timestamp = int.from_bytes(ts_bytes, 'little')
        uid = struct.unpack('<H', data[i + 6:i + 8])[0]
        status = data[i + 8]
        transitions.append((timestamp, uid, status))
    return transitions


def make_hook_json(uid: int, mode: HookMode, position: HookPosition,
                   enabled: bool = True, once: bool = False,
                   desired_status: str = "SUCCESS") -> str:
    """Create Hook JSON for HOOK_INSERT request."""
    return json.dumps({
        "enabled": enabled,
        "uid": uid,
        "mode": int(mode),
        "once": once,
        "desired_status": desired_status,
        "position": int(position),
    })


def make_unlock_json(uid: int, position: HookPosition,
                     desired_status: str = "SUCCESS",
                     remove_when_done: bool = False) -> str:
    """Create JSON for BREAKPOINT_UNLOCK request."""
    return json.dumps({
        "uid": uid,
        "desired_status": desired_status,
        "position": int(position),
        "remove_when_done": remove_when_done,
    })
