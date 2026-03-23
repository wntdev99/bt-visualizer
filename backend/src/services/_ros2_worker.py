"""Standalone ROS2 worker process. Subscribes to BT topics, writes JSON lines to stdout."""
import sys
import json
import rclpy
from rclpy.executors import SingleThreadedExecutor
from nav2_msgs.msg import BehaviorTreeLog


def main():
    bt_log_topic = sys.argv[1] if len(sys.argv) > 1 else "/behavior_tree_log"

    rclpy.init()
    node = rclpy.create_node("bt_visualizer_ros2_worker")
    executor = SingleThreadedExecutor()
    executor.add_node(node)

    def cb(msg):
        statuses = {}
        for event in msg.event_log:
            uid = hash(event.node_name) & 0xFFFF
            statuses[str(uid)] = [event.current_status, event.previous_status]
        line = json.dumps(statuses)
        sys.stdout.write(line + "\n")
        sys.stdout.flush()

    node.create_subscription(BehaviorTreeLog, bt_log_topic, cb, 10)
    node.get_logger().info(f"Worker subscribed to {bt_log_topic}")

    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()


if __name__ == "__main__":
    main()
