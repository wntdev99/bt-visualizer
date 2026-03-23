import { useCallback, useEffect, useRef } from 'react'
import { useMonitorStore } from '../stores/monitor-store'
import type { NodeStatus } from '../types/node-types'

export function useMonitor() {
  const wsRef = useRef<WebSocket | null>(null)
  const store = useMonitorStore

  const connect = useCallback((params: Record<string, unknown>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return

    const wsUrl = `ws://${window.location.host}/ws/monitor`
    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    ws.onopen = () => {
      ws.send(JSON.stringify({
        action: 'connect',
        ...params,
      }))
    }

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data)
      switch (msg.type) {
        case 'connected':
          store.getState().setConnected(true)
          store.getState().setCapabilities(
            msg.supportsHooks ?? false,
            msg.supportsRecording ?? false,
          )
          break
        case 'tree':
          store.getState().setTreeXml(msg.xml)
          break
        case 'status':
          store.getState().updateStatuses(msg.statuses as Record<string, NodeStatus>)
          break
        case 'blackboard':
          store.getState().updateBlackboard(msg.data)
          break
        case 'breakpoint_reached':
          store.getState().setBreakpointReached(msg.data)
          break
        case 'hook_inserted':
        case 'hook_removed':
        case 'all_hooks_removed':
          // Refresh hooks
          sendCommand({ action: 'hooks_dump' })
          break
        case 'hooks_dump':
          store.getState().setHooks(msg.data)
          break
        case 'disconnected':
          store.getState().reset()
          break
        case 'error':
          console.error('Monitor error:', msg.message)
          break
      }
    }

    ws.onclose = () => {
      store.getState().setConnected(false)
      wsRef.current = null
    }

    ws.onerror = () => {
      store.getState().setConnected(false)
    }
  }, [])

  const disconnect = useCallback(() => {
    sendCommand({ action: 'disconnect' })
    wsRef.current?.close()
    wsRef.current = null
    store.getState().reset()
  }, [])

  const sendCommand = useCallback((cmd: Record<string, unknown>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(cmd))
    }
  }, [])

  const insertBreakpoint = useCallback((uid: string, position: 'PRE' | 'POST' = 'PRE') => {
    sendCommand({ action: 'hook_insert', uid: parseInt(uid), mode: 'BREAKPOINT', position })
  }, [sendCommand])

  const removeBreakpoint = useCallback((uid: string) => {
    sendCommand({ action: 'hook_remove', uid: parseInt(uid) })
  }, [sendCommand])

  const unlockBreakpoint = useCallback((
    uid: string,
    desiredStatus: string = 'SUCCESS',
    position: 'PRE' | 'POST' = 'PRE',
  ) => {
    sendCommand({
      action: 'breakpoint_unlock',
      uid: parseInt(uid),
      desiredStatus,
      position,
      removeWhenDone: false,
    })
  }, [sendCommand])

  const insertFaultInjection = useCallback((uid: string, desiredStatus: string) => {
    sendCommand({
      action: 'hook_insert',
      uid: parseInt(uid),
      mode: 'REPLACE',
      position: 'PRE',
      desiredStatus,
    })
  }, [sendCommand])

  const removeAllHooks = useCallback(() => {
    sendCommand({ action: 'remove_all_hooks' })
  }, [sendCommand])

  const toggleRecording = useCallback((enable: boolean) => {
    sendCommand({ action: 'toggle_recording', enable })
  }, [sendCommand])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      wsRef.current?.close()
    }
  }, [])

  return {
    connect,
    disconnect,
    insertBreakpoint,
    removeBreakpoint,
    unlockBreakpoint,
    insertFaultInjection,
    removeAllHooks,
    toggleRecording,
    sendCommand,
  }
}
