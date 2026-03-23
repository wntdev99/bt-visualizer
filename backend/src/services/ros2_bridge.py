"""ROS2 Bridge: connects to Nav2 BT via a worker subprocess running rclpy.

uvicorn's event loop and Zenoh RMW's internal threads conflict when rclpy
runs in the same process. This bridge spawns `_ros2_worker.py` as a separate
OS process. The worker subscribes to BT topics and writes JSON lines to stdout.
A reader thread in the main process parses these lines to update statuses.
"""
import asyncio
import json
import os
import subprocess
import sys
import threading

from services.bt_monitor_backend import BTMonitorBackend

try:
    import rclpy  # noqa: F401 — only to check availability
    HAS_RCLPY = True
except ImportError:
    HAS_RCLPY = False

_WORKER_SCRIPT = os.path.join(os.path.dirname(__file__), "_ros2_worker.py")


class Ros2Bridge(BTMonitorBackend):
    def __init__(self):
        if not HAS_RCLPY:
            raise ImportError("rclpy is not installed")
        self._proc: subprocess.Popen | None = None
        self._reader_thread: threading.Thread | None = None
        self._connected = False
        self._lock = threading.Lock()
        self._tree_xml: str | None = None
        self._latest_statuses: dict[int, tuple[str, str | None]] = {}
        self._latest_blackboard: dict = {}

    async def connect(self, **kwargs):
        bt_log_topic = kwargs.get("bt_log_topic", "/behavior_tree_log")
        bt_xml_path = kwargs.get("bt_xml_path", "")

        # Load tree XML
        if bt_xml_path and os.path.isfile(bt_xml_path):
            with open(bt_xml_path) as f:
                self._tree_xml = f.read()

        # Spawn worker subprocess
        self._proc = subprocess.Popen(
            [sys.executable, _WORKER_SCRIPT, bt_log_topic],
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            text=True,
            bufsize=1,  # line-buffered
        )

        # Reader thread: parse JSON lines from worker stdout
        self._connected = True
        self._reader_thread = threading.Thread(target=self._read_stdout, daemon=True)
        self._reader_thread.start()

    def _read_stdout(self):
        assert self._proc and self._proc.stdout
        for line in self._proc.stdout:
            if not self._connected:
                break
            line = line.strip()
            if not line:
                continue
            try:
                raw = json.loads(line)
                statuses: dict[int, tuple[str, str | None]] = {}
                for uid_str, (cur, prev) in raw.items():
                    statuses[int(uid_str)] = (cur, prev)
                with self._lock:
                    self._latest_statuses = statuses
            except (json.JSONDecodeError, ValueError):
                pass

    async def disconnect(self):
        self._connected = False
        if self._proc:
            self._proc.terminate()
            try:
                self._proc.wait(timeout=3.0)
            except subprocess.TimeoutExpired:
                self._proc.kill()
            self._proc = None
        if self._reader_thread:
            self._reader_thread.join(timeout=2.0)
            self._reader_thread = None

    @property
    def connected(self) -> bool:
        return self._connected

    async def get_full_tree(self) -> str:
        if self._tree_xml:
            return self._tree_xml
        raise RuntimeError(
            "Tree XML not available. Provide bt_xml_path or ensure "
            "bt_navigator node is running with default_bt_xml_filename parameter."
        )

    async def get_status(self) -> dict[int, tuple[str, str | None]]:
        with self._lock:
            return dict(self._latest_statuses)

    async def get_blackboard(self, bb_name: str = "") -> dict:
        with self._lock:
            return dict(self._latest_blackboard)

    async def insert_hook(self, hook_json: str) -> None:
        raise NotImplementedError("Hooks not supported in ROS2 mode")

    async def remove_hook(self, hook_json: str) -> None:
        raise NotImplementedError("Hooks not supported in ROS2 mode")

    async def unlock_breakpoint(self, unlock_json: str) -> None:
        raise NotImplementedError("Breakpoints not supported in ROS2 mode")

    async def get_hooks_dump(self) -> str:
        return "[]"

    async def remove_all_hooks(self) -> None:
        pass

    async def toggle_recording(self, enable: bool) -> int:
        raise NotImplementedError("Recording not supported in ROS2 mode")

    async def get_transitions(self) -> bytes:
        return b""

    async def poll_breakpoint_notification(self) -> bytes | None:
        return None
