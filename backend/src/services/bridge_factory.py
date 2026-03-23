"""Factory for creating transport-specific BT monitor backends."""
from services.bt_monitor_backend import BTMonitorBackend


TRANSPORT_ZMQ = "zmq"
TRANSPORT_ROS2 = "ros2"
TRANSPORT_ZENOH = "zenoh"


def create_bridge(transport: str) -> BTMonitorBackend:
    if transport == TRANSPORT_ZMQ:
        from services.zmq_bridge import ZmqBridge
        return ZmqBridge()

    elif transport == TRANSPORT_ROS2:
        try:
            from services.ros2_bridge import Ros2Bridge
            return Ros2Bridge()
        except ImportError as e:
            raise RuntimeError(
                f"ROS2 dependencies not available: {e}. "
                "Install rclpy and nav2_msgs to use ROS2 transport."
            )

    elif transport == TRANSPORT_ZENOH:
        try:
            from services.zenoh_bridge import ZenohBridge
            return ZenohBridge()
        except ImportError as e:
            raise RuntimeError(
                f"Zenoh dependencies not available: {e}. "
                "Install eclipse-zenoh to use Zenoh transport."
            )

    else:
        raise ValueError(f"Unknown transport: {transport}")


def check_transport_availability() -> dict[str, bool]:
    """Check which transports are available on this system."""
    result = {TRANSPORT_ZMQ: False, TRANSPORT_ROS2: False, TRANSPORT_ZENOH: False}

    try:
        import zmq  # noqa: F401
        result[TRANSPORT_ZMQ] = True
    except ImportError:
        pass

    try:
        import rclpy  # noqa: F401
        result[TRANSPORT_ROS2] = True
    except ImportError:
        pass

    try:
        import zenoh  # noqa: F401
        result[TRANSPORT_ZENOH] = True
    except ImportError:
        pass

    return result
