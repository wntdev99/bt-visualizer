import { useMonitorStore } from '../../stores/monitor-store'
import { useMonitor } from '../../hooks/useMonitor'
import { NODE_STATUS_COLORS } from '../../types/node-types'
import { Pause, Play, XCircle, Trash2, Download, Upload } from 'lucide-react'
import { useRef } from 'react'

export default function BreakpointManager() {
  const { hooks, breakpointReached } = useMonitorStore()
  const { removeBreakpoint, unlockBreakpoint, removeAllHooks } = useMonitor()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const breakpoints = hooks.filter((h) => h.mode === 'BREAKPOINT')

  const handleExportBreakpoints = () => {
    const data = JSON.stringify(breakpoints, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'breakpoints.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="border-t border-[var(--border-color)]">
      <div className="flex items-center gap-1.5 px-3 py-1.5 border-b border-[var(--border-color)]">
        <Pause size={12} className="text-[var(--text-secondary)]" />
        <span className="text-xs font-semibold text-[var(--text-secondary)]">
          Breakpoints ({breakpoints.length})
        </span>
        <div className="flex-1" />
        <button
          onClick={handleExportBreakpoints}
          className="p-0.5 rounded hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
          title="Export breakpoints"
        >
          <Download size={11} />
        </button>
        <button
          onClick={removeAllHooks}
          className="p-0.5 rounded hover:bg-red-500/20 text-red-400"
          title="Remove all"
        >
          <Trash2 size={11} />
        </button>
      </div>

      {/* Breakpoint reached notification */}
      {breakpointReached && (
        <div className="p-2 bg-yellow-500/10 border-b border-yellow-500/30">
          <div className="text-xs text-yellow-400 font-semibold mb-1.5">
            Breakpoint Reached: Node {breakpointReached.uid}
          </div>
          <div className="flex gap-1">
            <button
              onClick={() => unlockBreakpoint(breakpointReached.uid, 'SUCCESS')}
              className="flex-1 px-2 py-1 rounded text-[10px] font-bold text-white"
              style={{ backgroundColor: NODE_STATUS_COLORS.SUCCESS }}
            >
              SUCCESS
            </button>
            <button
              onClick={() => unlockBreakpoint(breakpointReached.uid, 'FAILURE')}
              className="flex-1 px-2 py-1 rounded text-[10px] font-bold text-white"
              style={{ backgroundColor: NODE_STATUS_COLORS.FAILURE }}
            >
              FAILURE
            </button>
            <button
              onClick={() => unlockBreakpoint(breakpointReached.uid)}
              className="flex-1 px-2 py-1 rounded text-[10px] font-bold bg-[var(--bg-tertiary)] text-[var(--text-primary)]"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      <div className="max-h-32 overflow-y-auto">
        {breakpoints.length === 0 ? (
          <div className="p-3 text-xs text-[var(--text-secondary)] text-center">
            No breakpoints set
          </div>
        ) : (
          breakpoints.map((bp) => (
            <div
              key={`${bp.uid}-${bp.position}`}
              className="flex items-center gap-2 px-3 py-1.5 hover:bg-[var(--bg-tertiary)] text-xs"
            >
              <span className={`w-2 h-2 rounded-full ${bp.enabled ? 'bg-red-400' : 'bg-gray-500'}`} />
              <span className="text-[var(--text-primary)] font-mono">Node {bp.uid}</span>
              <span className="text-[var(--text-secondary)]">{bp.position}</span>
              <div className="flex-1" />
              <button
                onClick={() => removeBreakpoint(bp.uid)}
                className="p-0.5 rounded hover:bg-red-500/20 text-red-400"
              >
                <XCircle size={11} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
