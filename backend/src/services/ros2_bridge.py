"""ROS2 Bridge: connects to Nav2 BT via rclpy topics and services."""
import asyncio
import threading
import os

from services.bt_monitor_backend import BTMonitorBackend

try:
    import rclpy
    from rclpy.node import Node
    from rclpy.executors import SingleThreadedExecutor
    from rclpy.qos import QoSProfile, ReliabilityPolicy, DurabilityPolicy
    HAS_RCLPY = True
except ImportError:
    HAS_RCLPY = False


class Ros2Bridge(BTMonitorBackend):
    def __init__(self):
        if not HAS_RCLPY:
            raise ImportError("rclpy is not installed")
        self._node: Node | None = None
        self._executor: SingleThreadedExecutor | None = None
        self._spin_thread: threading.Thread | None = None
        self._connected = False
        self._lock = threading.Lock()
        self._tree_xml: str | None = None
        self._latest_statuses: dict[int, tuple[str, str | None]] = {}
        self._latest_blackboard: dict = {}
        self._loop: asyncio.AbstractEventLoop | None = None

    async def connect(self, **kwargs):
        bt_log_topic = kwargs.get("bt_log_topic", "/behavior_tree_log")
        bt_status_topic = kwargs.get("bt_status_topic", "/behavior_tree_status_changes")
        bt_xml_path = kwargs.get("bt_xml_path", "")

        self._loop = asyncio.get_running_loop()

        try:
            rclpy.init()
        except RuntimeError:
            pass  # already initialized

        self._node = rclpy.create_node("bt_visualizer_ros2_bridge")
        self._executor = SingleThreadedExecutor()
        self._executor.add_node(self._node)

        # Use default QoS (RELIABLE) for compatibility with most publishers,
        # plus a BEST_EFFORT variant as fallback for Nav2's real-time topics
        qos_reliable = 10  # default RELIABLE, depth=10
        qos_best_effort = QoSProfile(
            depth=10,
            reliability=ReliabilityPolicy.BEST_EFFORT,
            durability=DurabilityPolicy.VOLATILE,
        )

        # Subscribe to BehaviorTreeLog (try reliable first, best_effort as second sub)
        try:
            from nav2_msgs.msg import BehaviorTreeLog
            self._node.create_subscription(
                BehaviorTreeLog,
                bt_log_topic,
                self._bt_log_callback,
                qos_reliable,
            )
            self._node.create_subscription(
                BehaviorTreeLog,
                bt_log_topic,
                self._bt_log_callback,
                qos_best_effort,
            )
            self._node.get_logger().info(f"Subscribed to {bt_log_topic}")
        except ImportError:
            self._node.get_logger().warn("nav2_msgs not available")

        # Subscribe to BehaviorTreeStatusChange
        try:
            from nav2_msgs.msg import BehaviorTreeStatusChange
            self._node.create_subscription(
                BehaviorTreeStatusChange,
                bt_status_topic,
                self._bt_status_callback,
                qos_reliable,
            )
        except ImportError:
            pass

        # Load tree XML from file if specified
        if bt_xml_path and os.path.isfile(bt_xml_path):
            with open(bt_xml_path) as f:
                self._tree_xml = f.read()
        else:
            # Try to get from bt_navigator parameter
            await self._try_get_tree_from_param()

        # Start spin thread
        self._spin_thread = threading.Thread(target=self._spin_loop, daemon=True)
        self._spin_thread.start()
        self._connected = True

    async def _try_get_tree_from_param(self):
        """Try to retrieve BT XML path from bt_navigator node parameter."""
        if not self._node:
            return
        try:
            from rcl_interfaces.srv import GetParameters
            client = self._node.create_client(GetParameters, "/bt_navigator/get_parameters")
            if client.wait_for_service(timeout_sec=2.0):
                req = GetParameters.Request()
                req.names = ["default_bt_xml_filename"]
                future = client.call_async(req)
                # Wait briefly
                rclpy.spin_until_future_complete(self._node, future, timeout_sec=2.0)
                if future.result() and future.result().values:
                    xml_path = future.result().values[0].string_value
                    if xml_path and os.path.isfile(xml_path):
                        with open(xml_path) as f:
                            self._tree_xml = f.read()
        except Exception:
            pass

    def _spin_loop(self):
        while rclpy.ok() and self._connected:
            self._executor.spin_once(timeout_sec=0.1)

    def _bt_log_callback(self, msg):
        """Handle BehaviorTreeLog messages."""
        statuses: dict[int, tuple[str, str | None]] = {}
        for event in msg.event_log:
            uid = hash(event.node_name) & 0xFFFF
            current = event.current_status
            previous = event.previous_status
            statuses[uid] = (current, previous)
        with self._lock:
            self._latest_statuses = statuses

    def _bt_status_callback(self, msg):
        """Handle BehaviorTreeStatusChange messages."""
        uid = msg.uid if hasattr(msg, "uid") else hash(msg.node_name) & 0xFFFF
        current = msg.current_status if hasattr(msg, "current_status") else "IDLE"
        previous = msg.previous_status if hasattr(msg, "previous_status") else None
        with self._lock:
            self._latest_statuses[uid] = (current, previous)

    async def disconnect(self):
        self._connected = False
        if self._spin_thread:
            self._spin_thread.join(timeout=2.0)
            self._spin_thread = None
        if self._node:
            self._node.destroy_node()
            self._node = None
        if self._executor:
            self._executor.shutdown()
            self._executor = None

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
