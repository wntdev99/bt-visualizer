import { useMemo } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import { useMonitorStore } from '../../stores/monitor-store'
import { useMonitor } from '../../hooks/useMonitor'
import TreeCanvas from '../editor/TreeCanvas'
import ConnectionPanel from './ConnectionPanel'
import BlackboardViewer from './BlackboardViewer'
import BreakpointManager from './BreakpointManager'
import FaultInjection from './FaultInjection'
import { parseXmlToTree } from '../../lib/xml/parser'
import { Circle } from 'lucide-react'
import { useState } from 'react'

export default function MonitorView() {
  const { connected, treeXml, nodeStatuses, supportsHooks, transport } = useMonitorStore()
  const { insertBreakpoint, toggleRecording } = useMonitor()
  const [recording, setRecording] = useState(false)

  const tree = useMemo(() => {
    if (!treeXml) return null
    try {
      return parseXmlToTree(treeXml)
    } catch {
      return null
    }
  }, [treeXml])

  const handleToggleRecording = () => {
    const newState = !recording
    setRecording(newState)
    toggleRecording(newState)
  }

  return (
    <div className="h-full flex">
      {/* Left panel: connection + debug tools */}
      <div className="w-64 border-r border-[var(--border-color)] bg-[var(--bg-secondary)] flex flex-col shrink-0 overflow-y-auto">
        <ConnectionPanel />

        {connected && (
          <>
            {/* Transport info */}
            <div className="px-3 py-1.5 border-b border-[var(--border-color)]">
              <span className="text-[10px] uppercase font-semibold tracking-wider text-[var(--text-secondary)]">
                Transport: <span className="text-[var(--accent)]">{transport.toUpperCase()}</span>
              </span>
            </div>

            {/* Recording toggle (ZMQ only) */}
            {supportsHooks && (
              <div className="px-3 py-2 border-b border-[var(--border-color)]">
                <button
                  onClick={handleToggleRecording}
                  className={`w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                    recording
                      ? 'bg-red-500/20 text-red-400'
                      : 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Circle size={10} className={recording ? 'fill-red-400' : ''} />
                  {recording ? 'Stop Recording' : 'Start Recording'}
                </button>
              </div>
            )}

            <BlackboardViewer />
            {supportsHooks && <BreakpointManager />}
            {supportsHooks && <FaultInjection />}
          </>
        )}
      </div>

      {/* Main canvas */}
      <div className="flex-1">
        {!connected ? (
          <div className="h-full flex items-center justify-center text-[var(--text-secondary)]">
            <div className="text-center">
              <p className="text-lg mb-2">Monitor Mode</p>
              <p className="text-sm">Configure connection and click Connect</p>
            </div>
          </div>
        ) : !tree ? (
          <div className="h-full flex items-center justify-center text-[var(--text-secondary)]">
            <p>Waiting for tree data...</p>
          </div>
        ) : (
          <ReactFlowProvider>
            <TreeCanvas
              tree={tree}
              statusMap={nodeStatuses}
              onNodeSelect={(uid) => {
                if (uid) insertBreakpoint(uid)
              }}
              readOnly
            />
          </ReactFlowProvider>
        )}
      </div>
    </div>
  )
}
