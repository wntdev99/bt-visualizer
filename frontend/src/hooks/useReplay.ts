import { useCallback, useEffect, useRef } from 'react'
import { useReplayStore } from '../stores/replay-store'
import type { NodeStatus } from '../types/node-types'
import type { TransitionRecord } from '../types/tree-model'

export function useReplay() {
  const store = useReplayStore
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const stepForwardRef = useRef<() => void>(() => {})

  const computeStatusesAtIndex = useCallback((transitions: TransitionRecord[], index: number): Record<string, NodeStatus> => {
    const statuses: Record<string, NodeStatus> = {}
    for (let i = 0; i <= index && i < transitions.length; i++) {
      statuses[transitions[i].nodeUid] = transitions[i].newStatus
    }
    return statuses
  }, [])

  const stepForward = useCallback(() => {
    const { transitions, currentIndex, timeRange } = store.getState()
    let nextIndex = currentIndex + 1
    // Skip transitions outside time range
    while (nextIndex < transitions.length) {
      const ts = transitions[nextIndex].timestamp
      if (ts >= timeRange[0] && ts <= timeRange[1]) break
      nextIndex++
    }
    if (nextIndex >= transitions.length) {
      store.getState().setPlaying(false)
      return
    }
    store.getState().setCurrentIndex(nextIndex)
    store.getState().updateNodeStatuses(computeStatusesAtIndex(transitions, nextIndex))
  }, [computeStatusesAtIndex])

  const stepBackward = useCallback(() => {
    const { transitions, currentIndex, timeRange } = store.getState()
    let prevIndex = currentIndex - 1
    while (prevIndex >= 0) {
      const ts = transitions[prevIndex].timestamp
      if (ts >= timeRange[0] && ts <= timeRange[1]) break
      prevIndex--
    }
    if (prevIndex < 0) return
    store.getState().setCurrentIndex(prevIndex)
    store.getState().updateNodeStatuses(computeStatusesAtIndex(transitions, prevIndex))
  }, [computeStatusesAtIndex])

  const seekTo = useCallback((index: number) => {
    const { transitions } = store.getState()
    const clampedIndex = Math.max(0, Math.min(index, transitions.length - 1))
    store.getState().setCurrentIndex(clampedIndex)
    store.getState().updateNodeStatuses(computeStatusesAtIndex(transitions, clampedIndex))
  }, [computeStatusesAtIndex])

  // Keep ref in sync
  stepForwardRef.current = stepForward

  // Playback loop (stable effect - no dependency on stepForward)
  useEffect(() => {
    const unsubscribe = store.subscribe((state) => {
      if (state.playing) {
        if (timerRef.current) clearTimeout(timerRef.current)
        const { transitions, currentIndex, speed } = state
        if (currentIndex < transitions.length - 1) {
          const currentTs = transitions[currentIndex]?.timestamp || 0
          const nextTs = transitions[currentIndex + 1]?.timestamp || 0
          const deltaMs = (nextTs - currentTs) / 1000 / speed

          timerRef.current = setTimeout(() => {
            stepForwardRef.current()
          }, Math.max(1, Math.min(deltaMs, 2000)))
        } else {
          store.getState().setPlaying(false)
        }
      } else {
        if (timerRef.current) {
          clearTimeout(timerRef.current)
          timerRef.current = null
        }
      }
    })

    return () => {
      unsubscribe()
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const loadLogFile = useCallback(async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)

    const resp = await fetch('/api/replay/load', { method: 'POST', body: formData })
    if (!resp.ok) {
      throw new Error(`Failed to load log: ${resp.statusText}`)
    }
    const data = await resp.json()

    const transitions: TransitionRecord[] = (data.transitions || []).map((t: Record<string, unknown>) => ({
      timestamp: t.timestamp as number,
      nodeUid: String(t.nodeUid),
      prevStatus: 'IDLE' as NodeStatus,
      newStatus: (t.status || 'IDLE') as NodeStatus,
    }))

    store.getState().loadLog(data.xml, transitions)
  }, [])

  return {
    stepForward,
    stepBackward,
    seekTo,
    loadLogFile,
  }
}
