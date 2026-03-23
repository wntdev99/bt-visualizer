"""Zenoh Bridge: connects to ROS2 BT topics via Zenoh protocol."""
import asyncio
import threading
import os

from services.bt_monitor_backend import BTMonitorBackend

try:
    import zenoh
    HAS_ZENOH = True
except ImportError:
    HAS_ZENOH = False

# Try rclpy for CDR deserialization
try:
    import rclpy.serialization
    from nav2_msgs.msg import BehaviorTreeLog, BehaviorTreeStatusChange
    HAS_RCLPY_DESER = True
except ImportError:
    HAS_RCLPY_DESER = False


def _deserialize_bt_log(payload: bytes) -> dict[int, tuple[str, str | None]]:
    """Deserialize BehaviorTreeLog from CDR bytes."""
    if HAS_RCLPY_DESER:
        msg = rclpy.serialization.deserialize_message(payload, BehaviorTreeLog)
        statuses: dict[int, tuple[str, str | None]] = {}
        for event in msg.event_log:
            uid = hash(event.node_name) & 0xFFFF
            statuses[uid] = (event.current_status, event.previous_status)
        return statuses
    # Fallback: cannot deserialize without rclpy
    return {}


class ZenohBridge(BTMonitorBackend):
    def __init__(self):
        if not HAS_ZENOH:
            raise ImportError("eclipse-zenoh is not installed")
        self._session = None
        self._connected = False
        self._subscribers = []
        self._lock = threading.Lock()
        self._tree_xml: str | None = None
        self._latest_statuses: dict[int, tuple[str, str | None]] = {}
        self._latest_blackboard: dict = {}

    async def connect(self, **kwargs):
        locator = kwargs.get("locator", "tcp/localhost:7447")
        bt_log_key = kwargs.get("bt_log_key", "rt/behavior_tree_log")
        bt_status_key = kwargs.get("bt_status_key", "rt/behavior_tree_status_changes")
        bt_xml_path = kwargs.get("bt_xml_path", "")

        config = zenoh.Config()
        if locator:
            config.insert_json5("connect/endpoints", f'["{locator}"]')

        self._session = zenoh.open(config)

        # Subscribe to BT log topic
        sub = self._session.declare_subscriber(
            bt_log_key,
            self._on_bt_log,
        )
        self._subscribers.append(sub)

        # Load tree XML from file if specified
        if bt_xml_path and os.path.isfile(bt_xml_path):
            with open(bt_xml_path) as f:
                self._tree_xml = f.read()

        self._connected = True

    def _on_bt_log(self, sample):
        """Zenoh callback for BT log messages."""
        try:
            payload = sample.payload.to_bytes()
            statuses = _deserialize_bt_log(payload)
            if statuses:
                with self._lock:
                    self._latest_statuses = statuses
        except Exception:
            pass

    async def disconnect(self):
        self._connected = False
        for sub in self._subscribers:
            try:
                sub.undeclare()
            except Exception:
                pass
        self._subscribers.clear()
        if self._session:
            self._session.close()
            self._session = None

    @property
    def connected(self) -> bool:
        return self._connected

    async def get_full_tree(self) -> str:
        if self._tree_xml:
            return self._tree_xml
        raise RuntimeError(
            "Tree XML not available via Zenoh. Provide bt_xml_path."
        )

    async def get_status(self) -> dict[int, tuple[str, str | None]]:
        with self._lock:
            return dict(self._latest_statuses)

    async def get_blackboard(self, bb_name: str = "") -> dict:
        with self._lock:
            return dict(self._latest_blackboard)

    async def insert_hook(self, hook_json: str) -> None:
        raise NotImplementedError("Hooks not supported in Zenoh mode")

    async def remove_hook(self, hook_json: str) -> None:
        raise NotImplementedError("Hooks not supported in Zenoh mode")

    async def unlock_breakpoint(self, unlock_json: str) -> None:
        raise NotImplementedError("Breakpoints not supported in Zenoh mode")

    async def get_hooks_dump(self) -> str:
        return "[]"

    async def remove_all_hooks(self) -> None:
        pass

    async def toggle_recording(self, enable: bool) -> int:
        raise NotImplementedError("Recording not supported in Zenoh mode")

    async def get_transitions(self) -> bytes:
        return b""

    async def poll_breakpoint_notification(self) -> bytes | None:
        return None
