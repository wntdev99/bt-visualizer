import { create } from 'zustand'
import type { NodeStatus } from '../types/node-types'

interface HookEntry {
  uid: string
  enabled: boolean
  mode: 'BREAKPOINT' | 'REPLACE'
  position: 'PRE' | 'POST'
  once: boolean
  desiredStatus?: NodeStatus
}

export type TransportType = 'zmq' | 'ros2' | 'zenoh'

interface MonitorState {
  connected: boolean
  transport: TransportType
  host: string
  serverPort: number
  publisherPort: number
  // ROS2 fields
  btLogTopic: string
  btStatusTopic: string
  btXmlPath: string
  // Zenoh fields
  zenohLocator: string
  zenohBtLogKey: string
  // Capabilities
  supportsHooks: boolean
  supportsRecording: boolean

  treeXml: string | null
  nodeStatuses: Record<string, NodeStatus>
  blackboard: Record<string, unknown>
  hooks: HookEntry[]
  breakpointReached: { uid: string; position: string } | null
  transitioning: boolean

  setTransport: (t: TransportType) => void
  setConnection: (host: string, serverPort: number, publisherPort: number) => void
  setConnected: (connected: boolean) => void
  setCapabilities: (hooks: boolean, recording: boolean) => void
  setTreeXml: (xml: string) => void
  updateStatuses: (statuses: Record<string, NodeStatus>) => void
  updateBlackboard: (bb: Record<string, unknown>) => void
  setHooks: (hooks: HookEntry[]) => void
  setBreakpointReached: (bp: { uid: string; position: string } | null) => void
  reset: () => void
}

export const useMonitorStore = create<MonitorState>()((set) => ({
  connected: false,
  transport: 'zmq' as TransportType,
  host: 'localhost',
  serverPort: 1667,
  publisherPort: 1668,
  btLogTopic: '/behavior_tree_log',
  btStatusTopic: '/behavior_tree_status_changes',
  btXmlPath: '',
  zenohLocator: 'tcp/localhost:7447',
  zenohBtLogKey: 'rt/behavior_tree_log',
  supportsHooks: false,
  supportsRecording: false,
  treeXml: null,
  nodeStatuses: {},
  blackboard: {},
  hooks: [],
  breakpointReached: null,
  transitioning: false,

  setTransport: (transport) => set({ transport }),
  setConnection: (host, serverPort, publisherPort) => set({ host, serverPort, publisherPort }),
  setConnected: (connected) => set({ connected }),
  setCapabilities: (supportsHooks, supportsRecording) => set({ supportsHooks, supportsRecording }),
  setTreeXml: (xml) => set({ treeXml: xml }),
  updateStatuses: (statuses) => set({ nodeStatuses: statuses }),
  updateBlackboard: (bb) => set({ blackboard: bb }),
  setHooks: (hooks) => set({ hooks }),
  setBreakpointReached: (bp) => set({ breakpointReached: bp }),
  reset: () => set({
    connected: false,
    supportsHooks: false,
    supportsRecording: false,
    treeXml: null,
    nodeStatuses: {},
    blackboard: {},
    hooks: [],
    breakpointReached: null,
  }),
}))
