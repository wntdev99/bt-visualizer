import { useAppStore } from '../../stores/app-store'
import { useEditorStore } from '../../stores/editor-store'
import { useMonitorStore } from '../../stores/monitor-store'

export default function StatusBar() {
  const mode = useAppStore((s) => s.mode)
  const { project, activeTreeId } = useEditorStore()
  const { connected, host, serverPort } = useMonitorStore()

  const activeTree = activeTreeId ? project.trees[activeTreeId] : null
  const nodeCount = activeTree ? Object.keys(activeTree.nodes).length : 0

  return (
    <div className="h-6 flex items-center px-3 border-t border-[var(--border-color)] bg-[var(--bg-secondary)] text-[10px] text-[var(--text-secondary)] gap-4 shrink-0">
      <span>Mode: {mode.toUpperCase()}</span>
      {mode === 'editor' && activeTreeId && (
        <>
          <span>Tree: {activeTreeId}</span>
          <span>Nodes: {nodeCount}</span>
        </>
      )}
      {mode === 'monitor' && (
        <span className="flex items-center gap-1.5">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              connected ? 'bg-green-400' : 'bg-red-400'
            }`}
          />
          {connected ? `Connected to ${host}:${serverPort}` : 'Disconnected'}
        </span>
      )}
    </div>
  )
}
