import { create } from 'zustand'
import type { NodeStatus } from '../types/node-types'
import type { TransitionRecord } from '../types/tree-model'

interface ReplayState {
  loaded: boolean
  treeXml: string | null
  transitions: TransitionRecord[]
  currentIndex: number
  playing: boolean
  speed: number
  timeRange: [number, number]
  nodeStatuses: Record<string, NodeStatus>

  loadLog: (xml: string, transitions: TransitionRecord[]) => void
  setCurrentIndex: (index: number) => void
  setPlaying: (playing: boolean) => void
  setSpeed: (speed: number) => void
  setTimeRange: (range: [number, number]) => void
  updateNodeStatuses: (statuses: Record<string, NodeStatus>) => void
  reset: () => void
}

export const useReplayStore = create<ReplayState>()((set) => ({
  loaded: false,
  treeXml: null,
  transitions: [],
  currentIndex: 0,
  playing: false,
  speed: 1,
  timeRange: [0, 0],
  nodeStatuses: {},

  loadLog: (xml, transitions) => {
    const times = transitions.map((t) => t.timestamp)
    const min = Math.min(...times)
    const max = Math.max(...times)
    set({
      loaded: true,
      treeXml: xml,
      transitions,
      currentIndex: 0,
      playing: false,
      timeRange: [min, max],
      nodeStatuses: {},
    })
  },

  setCurrentIndex: (index) => set({ currentIndex: index }),
  setPlaying: (playing) => set({ playing }),
  setSpeed: (speed) => set({ speed }),
  setTimeRange: (range) => set({ timeRange: range }),
  updateNodeStatuses: (statuses) => set({ nodeStatuses: statuses }),
  reset: () => set({
    loaded: false,
    treeXml: null,
    transitions: [],
    currentIndex: 0,
    playing: false,
    speed: 1,
    timeRange: [0, 0],
    nodeStatuses: {},
  }),
}))
