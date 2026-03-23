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

interface MonitorState {
  connected: boolean
  host: string
  serverPort: number
  publisherPort: number
  treeXml: string | null
  nodeStatuses: Record<string, NodeStatus>
  blackboard: Record<string, unknown>
  hooks: HookEntry[]
  breakpointReached: { uid: string; position: string } | null
  transitioning: boolean

  setConnection: (host: string, serverPort: number, publisherPort: number) => void
  setConnected: (connected: boolean) => void
  setTreeXml: (xml: string) => void
  updateStatuses: (statuses: Record<string, NodeStatus>) => void
  updateBlackboard: (bb: Record<string, unknown>) => void
  setHooks: (hooks: HookEntry[]) => void
  setBreakpointReached: (bp: { uid: string; position: string } | null) => void
  reset: () => void
}

export const useMonitorStore = create<MonitorState>()((set) => ({
  connected: false,
  host: 'localhost',
  serverPort: 1667,
  publisherPort: 1668,
  treeXml: null,
  nodeStatuses: {},
  blackboard: {},
  hooks: [],
  breakpointReached: null,
  transitioning: false,

  setConnection: (host, serverPort, publisherPort) => set({ host, serverPort, publisherPort }),
  setConnected: (connected) => set({ connected }),
  setTreeXml: (xml) => set({ treeXml: xml }),
  updateStatuses: (statuses) => set({ nodeStatuses: statuses }),
  updateBlackboard: (bb) => set({ blackboard: bb }),
  setHooks: (hooks) => set({ hooks }),
  setBreakpointReached: (bp) => set({ breakpointReached: bp }),
  reset: () => set({
    connected: false,
    treeXml: null,
    nodeStatuses: {},
    blackboard: {},
    hooks: [],
    breakpointReached: null,
  }),
}))
