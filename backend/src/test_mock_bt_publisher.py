"""Mock BehaviorTreeLog publisher for testing ROS2 Bridge without Nav2."""
import rclpy
from rclpy.node import Node
from nav2_msgs.msg import BehaviorTreeLog, BehaviorTreeStatusChange
import random
import time

SAMPLE_NODES = [
    ("RecoveryNode", "Control"),
    ("PipelineSequence", "Control"),
    ("RateController", "Decorator"),
    ("ComputePathToPose", "Action"),
    ("FollowPath", "Action"),
    ("GoalReached", "Condition"),
    ("ClearEntireCostmap", "Action"),
    ("Spin", "Action"),
    ("Wait", "Action"),
    ("BackUp", "Action"),
    ("GoalUpdated", "Condition"),
    ("IsPathValid", "Condition"),
]

STATUSES = ["IDLE", "RUNNING", "SUCCESS", "FAILURE"]


class MockBTPublisher(Node):
    def __init__(self):
        super().__init__("mock_bt_publisher")
        self.bt_log_pub = self.create_publisher(BehaviorTreeLog, "/behavior_tree_log", 10)
        self.tick_count = 0
        self.node_states = {name: "IDLE" for name, _ in SAMPLE_NODES}
        self.timer = self.create_timer(0.5, self.publish_tick)
        self.get_logger().info("Mock BT publisher started (0.5s interval)")

    def publish_tick(self):
        self.tick_count += 1
        msg = BehaviorTreeLog()

        # Simulate BT execution pattern
        for node_name, category in SAMPLE_NODES:
            prev = self.node_states[node_name]

            # Simple state machine simulation
            if self.tick_count % 10 < 3:
                # Planning phase
                if node_name == "ComputePathToPose":
                    new = "RUNNING"
                elif node_name == "FollowPath":
                    new = "IDLE"
                elif node_name == "GoalReached":
                    new = "FAILURE"
                elif node_name in ("PipelineSequence", "RecoveryNode"):
                    new = "RUNNING"
                elif node_name == "RateController":
                    new = "RUNNING"
                else:
                    new = "IDLE"
            elif self.tick_count % 10 < 7:
                # Following phase
                if node_name == "ComputePathToPose":
                    new = "SUCCESS"
                elif node_name == "FollowPath":
                    new = "RUNNING"
                elif node_name == "GoalReached":
                    new = "FAILURE"
                elif node_name == "IsPathValid":
                    new = "SUCCESS"
                elif node_name in ("PipelineSequence", "RecoveryNode"):
                    new = "RUNNING"
                else:
                    new = "IDLE"
            elif self.tick_count % 10 < 9:
                # Recovery phase
                if node_name in ("ClearEntireCostmap", "Spin"):
                    new = random.choice(["RUNNING", "SUCCESS"])
                elif node_name == "FollowPath":
                    new = "FAILURE"
                elif node_name == "RecoveryNode":
                    new = "RUNNING"
                else:
                    new = "IDLE"
            else:
                # Goal reached
                if node_name == "GoalReached":
                    new = "SUCCESS"
                elif node_name in ("PipelineSequence", "RecoveryNode"):
                    new = "SUCCESS"
                else:
                    new = "IDLE"

            self.node_states[node_name] = new

            event = BehaviorTreeStatusChange()
            event.node_name = node_name
            event.previous_status = prev
            event.current_status = new
            event.timestamp = self.get_clock().now().to_msg()
            msg.event_log.append(event)

        self.bt_log_pub.publish(msg)

        # Print summary
        running = [n for n, s in self.node_states.items() if s == "RUNNING"]
        self.get_logger().info(
            f"Tick {self.tick_count}: {len(running)} RUNNING nodes: {running}"
        )


def main():
    rclpy.init()
    node = MockBTPublisher()
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()


if __name__ == "__main__":
    main()
