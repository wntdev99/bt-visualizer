export const NodeCategory = {
  Control: 'Control',
  Decorator: 'Decorator',
  Action: 'Action',
  Condition: 'Condition',
  SubTree: 'SubTree',
} as const
export type NodeCategory = (typeof NodeCategory)[keyof typeof NodeCategory]

export const NodeStatus = {
  IDLE: 'IDLE',
  RUNNING: 'RUNNING',
  SUCCESS: 'SUCCESS',
  FAILURE: 'FAILURE',
} as const
export type NodeStatus = (typeof NodeStatus)[keyof typeof NodeStatus]

export const NODE_STATUS_COLORS: Record<NodeStatus, string> = {
  IDLE: '#6b7280',
  RUNNING: '#f59e0b',
  SUCCESS: '#10b981',
  FAILURE: '#ef4444',
}

export const NODE_CATEGORY_COLORS: Record<NodeCategory, string> = {
  Control: '#3b82f6',
  Decorator: '#22c55e',
  Action: '#f97316',
  Condition: '#eab308',
  SubTree: '#a855f7',
}

export interface PortDefinition {
  name: string
  direction: 'input' | 'output' | 'inout'
  type?: string
  defaultValue?: string
  description?: string
}

export interface NodeModel {
  id: string
  registrationName: string
  category: NodeCategory

  ports: PortDefinition[]
}

export const BUILTIN_CONTROL_NODES = [
  'Sequence', 'ReactiveSequence', 'SequenceWithMemory',
  'Selector', 'ReactiveFallback', 'FallbackWithMemory',
  'Parallel', 'ParallelAll',
  'IfThenElse', 'WhileDoElse', 'Switch2', 'Switch3', 'Switch4', 'Switch5', 'Switch6',
] as const

export const BUILTIN_DECORATOR_NODES = [
  'Inverter', 'ForceSuccess', 'ForceFailure',
  'Repeat', 'RetryUntilSuccessful',
  'KeepRunningUntilFailure', 'RunOnce',
  'Delay', 'Timeout',
] as const

export const BUILTIN_ACTION_NODES = [
  'AlwaysSuccess', 'AlwaysFailure',
  'SetBlackboard', 'UnsetBlackboard',
  'ScriptNode', 'Sleep',
] as const

export const BUILTIN_CONDITION_NODES = [
  'ScriptCondition',
] as const
