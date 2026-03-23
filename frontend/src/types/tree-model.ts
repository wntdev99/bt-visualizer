import type { NodeCategory, NodeStatus, PortDefinition } from './node-types'

export interface PortValue {
  name: string
  value: string // literal or "{blackboard_key}"
}

export interface BTNode {
  uid: string
  registrationName: string
  instanceName?: string
  category: NodeCategory
  ports: PortValue[]
  children: string[] // child uid references
  parentUid?: string
}

export interface BehaviorTree {
  id: string
  nodes: Record<string, BTNode>
  rootNodeUid: string
}

export interface TreeNodesModel {
  nodeModels: Record<string, {
    category: NodeCategory
    ports: PortDefinition[]
  }>
}

export interface BTProject {
  trees: Record<string, BehaviorTree> // tree ID -> tree
  nodesModel: TreeNodesModel
  includes: string[]
  mainTreeId?: string
}

export interface MonitorState {
  connected: boolean
  host: string
  serverPort: number
  publisherPort: number
  treeXml?: string
  nodeStatuses: Record<string, NodeStatus>
  blackboard: Record<string, unknown>
  breakpoints: Set<string>
}

export interface TransitionRecord {
  timestamp: number // microseconds
  nodeUid: string
  prevStatus: NodeStatus
  newStatus: NodeStatus
}

export interface ReplayState {
  loaded: boolean
  treeXml?: string
  transitions: TransitionRecord[]
  currentIndex: number
  playing: boolean
  speed: number // 0.25, 0.5, 1, 2, 4
  timeRange: [number, number] // start, end microseconds
}
