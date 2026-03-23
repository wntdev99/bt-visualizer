/**
 * Nav2 BT node definitions (from nav2_behavior_tree/nav2_tree_nodes.xml).
 * Hardcoded for stability; API fallback available via /api/nav2/nodes.
 */

export const NAV2_ACTION_NODES = [
  'NavigateToPose', 'NavigateThroughPoses',
  'ComputePathToPose', 'ComputePathThroughPoses',
  'FollowPath', 'SmoothPath', 'TruncatePath', 'TruncatePathLocal',
  'BackUp', 'Spin', 'Wait', 'DriveOnHeading', 'AssistedTeleop',
  'ClearEntireCostmap', 'ClearCostmapExceptRegion',
  'ClearCostmapAroundRobot', 'ClearCostmapAroundPose',
  'PlannerSelector', 'ControllerSelector', 'SmootherSelector',
  'GoalCheckerSelector', 'ProgressCheckerSelector',
  'ReinitializeGlobalLocalization', 'RemovePassedGoals',
  'CancelControl', 'CancelBackUp', 'CancelDriveOnHeading',
  'CancelSpin', 'CancelAssistedTeleop', 'CancelWait',
] as const

export const NAV2_CONDITION_NODES = [
  'GoalReached', 'IsStuck', 'TransformAvailable',
  'GoalUpdated', 'GlobalUpdatedGoal',
  'IsBatteryLow', 'IsBatteryCharging',
  'DistanceTraveled', 'TimeExpired', 'PathExpiringTimer',
  'InitialPoseReceived', 'IsPathValid',
  'WouldAControllerRecoveryHelp', 'WouldAPlannerRecoveryHelp',
  'WouldASmootherRecoveryHelp', 'AreErrorCodesPresent',
] as const

export const NAV2_CONTROL_NODES = [
  'PipelineSequence', 'RecoveryNode', 'RoundRobin',
] as const

export const NAV2_DECORATOR_NODES = [
  'RateController', 'DistanceController', 'SpeedController',
  'SingleTrigger', 'GoalUpdater',
  'PathLongerOnApproach', 'GoalUpdatedController',
] as const

export interface Nav2PortDef {
  name: string
  direction: 'input' | 'output' | 'inout'
  defaultValue?: string
  description?: string
}

export const NAV2_NODE_PORTS: Record<string, Nav2PortDef[]> = {
  // Actions - Navigation
  NavigateToPose: [
    { name: 'goal', direction: 'input' },
    { name: 'server_name', direction: 'input' },
    { name: 'server_timeout', direction: 'input' },
    { name: 'behavior_tree', direction: 'input' },
    { name: 'error_code_id', direction: 'output' },
  ],
  NavigateThroughPoses: [
    { name: 'goals', direction: 'input' },
    { name: 'server_name', direction: 'input' },
    { name: 'server_timeout', direction: 'input' },
    { name: 'behavior_tree', direction: 'input' },
    { name: 'error_code_id', direction: 'output' },
  ],
  ComputePathToPose: [
    { name: 'goal', direction: 'input' },
    { name: 'start', direction: 'input' },
    { name: 'use_start', direction: 'input' },
    { name: 'planner_id', direction: 'input' },
    { name: 'server_name', direction: 'input' },
    { name: 'server_timeout', direction: 'input' },
    { name: 'path', direction: 'output' },
    { name: 'error_code_id', direction: 'output' },
  ],
  ComputePathThroughPoses: [
    { name: 'goals', direction: 'input' },
    { name: 'start', direction: 'input' },
    { name: 'planner_id', direction: 'input' },
    { name: 'server_name', direction: 'input' },
    { name: 'server_timeout', direction: 'input' },
    { name: 'path', direction: 'output' },
    { name: 'error_code_id', direction: 'output' },
  ],
  FollowPath: [
    { name: 'controller_id', direction: 'input', defaultValue: 'FollowPath' },
    { name: 'path', direction: 'input' },
    { name: 'goal_checker_id', direction: 'input' },
    { name: 'progress_checker_id', direction: 'input' },
    { name: 'server_name', direction: 'input' },
    { name: 'server_timeout', direction: 'input' },
    { name: 'error_code_id', direction: 'output' },
  ],
  SmoothPath: [
    { name: 'smoother_id', direction: 'input', defaultValue: 'SmoothPath' },
    { name: 'unsmoothed_path', direction: 'input' },
    { name: 'max_smoothing_duration', direction: 'input' },
    { name: 'check_for_collisions', direction: 'input' },
    { name: 'smoothed_path', direction: 'output' },
    { name: 'smoothing_duration', direction: 'output' },
    { name: 'was_completed', direction: 'output' },
  ],
  // Actions - Behaviors
  BackUp: [
    { name: 'backup_dist', direction: 'input' },
    { name: 'backup_speed', direction: 'input' },
    { name: 'time_allowance', direction: 'input' },
    { name: 'server_name', direction: 'input' },
    { name: 'server_timeout', direction: 'input' },
    { name: 'error_code_id', direction: 'output' },
  ],
  Spin: [
    { name: 'spin_dist', direction: 'input' },
    { name: 'time_allowance', direction: 'input' },
    { name: 'server_name', direction: 'input' },
    { name: 'server_timeout', direction: 'input' },
    { name: 'error_code_id', direction: 'output' },
  ],
  Wait: [
    { name: 'wait_duration', direction: 'input' },
    { name: 'server_name', direction: 'input' },
    { name: 'server_timeout', direction: 'input' },
  ],
  DriveOnHeading: [
    { name: 'dist_to_travel', direction: 'input' },
    { name: 'speed', direction: 'input' },
    { name: 'time_allowance', direction: 'input' },
    { name: 'server_name', direction: 'input' },
    { name: 'server_timeout', direction: 'input' },
    { name: 'error_code_id', direction: 'output' },
  ],
  AssistedTeleop: [
    { name: 'time_allowance', direction: 'input' },
    { name: 'is_recovery', direction: 'input' },
    { name: 'server_name', direction: 'input' },
    { name: 'server_timeout', direction: 'input' },
    { name: 'error_code_id', direction: 'output' },
  ],
  // Actions - Costmap
  ClearEntireCostmap: [
    { name: 'service_name', direction: 'input' },
    { name: 'server_timeout', direction: 'input' },
  ],
  ClearCostmapExceptRegion: [
    { name: 'service_name', direction: 'input' },
    { name: 'server_timeout', direction: 'input' },
    { name: 'reset_distance', direction: 'input' },
  ],
  ClearCostmapAroundRobot: [
    { name: 'service_name', direction: 'input' },
    { name: 'server_timeout', direction: 'input' },
    { name: 'reset_distance', direction: 'input' },
  ],
  // Actions - Selectors
  PlannerSelector: [
    { name: 'topic_name', direction: 'input' },
    { name: 'default_planner', direction: 'input' },
    { name: 'selected_planner', direction: 'output' },
  ],
  ControllerSelector: [
    { name: 'topic_name', direction: 'input' },
    { name: 'default_controller', direction: 'input' },
    { name: 'selected_controller', direction: 'output' },
  ],
  // Conditions
  GoalReached: [
    { name: 'goal', direction: 'input' },
    { name: 'global_frame', direction: 'input' },
    { name: 'robot_base_frame', direction: 'input' },
  ],
  IsBatteryLow: [
    { name: 'min_battery', direction: 'input' },
    { name: 'battery_topic', direction: 'input' },
    { name: 'is_voltage', direction: 'input' },
  ],
  IsPathValid: [
    { name: 'path', direction: 'input' },
    { name: 'server_timeout', direction: 'input' },
  ],
  TimeExpired: [
    { name: 'seconds', direction: 'input' },
  ],
  DistanceTraveled: [
    { name: 'distance', direction: 'input' },
    { name: 'global_frame', direction: 'input' },
    { name: 'robot_base_frame', direction: 'input' },
  ],
  AreErrorCodesPresent: [
    { name: 'error_code', direction: 'input' },
    { name: 'error_codes_to_check', direction: 'input' },
  ],
  // Controls
  RecoveryNode: [
    { name: 'number_of_retries', direction: 'input' },
  ],
  // Decorators
  RateController: [
    { name: 'hz', direction: 'input' },
  ],
  DistanceController: [
    { name: 'distance', direction: 'input' },
    { name: 'global_frame', direction: 'input' },
    { name: 'robot_base_frame', direction: 'input' },
  ],
  SpeedController: [
    { name: 'min_rate', direction: 'input' },
    { name: 'max_rate', direction: 'input' },
    { name: 'min_speed', direction: 'input' },
    { name: 'max_speed', direction: 'input' },
    { name: 'goal', direction: 'input' },
    { name: 'goals', direction: 'input' },
  ],
  GoalUpdater: [
    { name: 'input_goal', direction: 'input' },
    { name: 'output_goal', direction: 'output' },
  ],
  PathLongerOnApproach: [
    { name: 'path', direction: 'input' },
    { name: 'prox_len', direction: 'input' },
    { name: 'length_factor', direction: 'input' },
  ],
}
