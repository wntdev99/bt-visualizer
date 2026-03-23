from pydantic import BaseModel


class Settings(BaseModel):
    # Default transport
    transport: str = "zmq"  # "zmq" | "ros2" | "zenoh"

    # ZMQ settings
    zmq_server_port: int = 1667
    zmq_publisher_port: int = 1668
    zmq_host: str = "localhost"

    # Polling intervals
    status_poll_ms: int = 100
    blackboard_poll_ms: int = 500

    # ROS2 settings
    ros2_bt_status_topic: str = "/behavior_tree_status_changes"
    ros2_bt_log_topic: str = "/behavior_tree_log"
    ros2_bt_xml_path: str = ""  # optional: path to BT XML file

    # Zenoh settings
    zenoh_locator: str = "tcp/localhost:7447"
    zenoh_bt_log_key: str = "rt/behavior_tree_log"
    zenoh_bt_status_key: str = "rt/behavior_tree_status_changes"


settings = Settings()
