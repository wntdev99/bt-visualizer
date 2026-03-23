import { useState } from 'react'
import { useMonitorStore } from '../../stores/monitor-store'
import { useMonitor } from '../../hooks/useMonitor'
import { NODE_STATUS_COLORS, type NodeStatus } from '../../types/node-types'
import { Zap, Trash2 } from 'lucide-react'

export default function FaultInjection() {
  const { hooks } = useMonitorStore()
  const { insertFaultInjection, removeBreakpoint, removeAllHooks } = useMonitor()
  const [selectedUid, setSelectedUid] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('FAILURE')

  const replacements = hooks.filter((h) => h.mode === 'REPLACE')

  const handleInject = () => {
    if (!selectedUid.trim()) return
    insertFaultInjection(selectedUid.trim(), selectedStatus)
    setSelectedUid('')
  }

  return (
    <div className="border-t border-[var(--border-color)]">
      <div className="flex items-center gap-1.5 px-3 py-1.5 border-b border-[var(--border-color)]">
        <Zap size={12} className="text-orange-400" />
        <span className="text-xs font-semibold text-[var(--text-secondary)]">
          Fault Injection ({replacements.length})
        </span>
      </div>

      <div className="p-2 space-y-1.5">
        <div className="flex gap-1">
          <input
            type="text"
            value={selectedUid}
            onChange={(e) => setSelectedUid(e.target.value)}
            placeholder="Node UID"
            className="flex-1 px-2 py-1 text-xs bg-[var(--bg-primary)] border border-[var(--border-color)] rounded text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          />
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-2 py-1 text-xs bg-[var(--bg-primary)] border border-[var(--border-color)] rounded text-[var(--text-primary)] outline-none"
          >
            <option value="SUCCESS">SUCCESS</option>
            <option value="FAILURE">FAILURE</option>
            <option value="RUNNING">RUNNING</option>
          </select>
        </div>
        <button
          onClick={handleInject}
          disabled={!selectedUid.trim()}
          className="w-full px-2 py-1 rounded text-xs font-medium bg-orange-500/10 text-orange-400 hover:bg-orange-500/20 disabled:opacity-50 transition-colors"
        >
          Inject Fault
        </button>
      </div>

      <div className="max-h-24 overflow-y-auto">
        {replacements.map((r) => (
          <div
            key={`${r.uid}-replace`}
            className="flex items-center gap-2 px-3 py-1 hover:bg-[var(--bg-tertiary)] text-xs"
          >
            <Zap size={10} className="text-orange-400" />
            <span className="font-mono text-[var(--text-primary)]">Node {r.uid}</span>
            <span
              className="px-1 py-0.5 rounded text-[9px] font-bold text-white"
              style={{ backgroundColor: NODE_STATUS_COLORS[(r.desiredStatus || 'FAILURE') as NodeStatus] }}
            >
              {r.desiredStatus}
            </span>
            <div className="flex-1" />
            <button
              onClick={() => removeBreakpoint(r.uid)}
              className="p-0.5 rounded hover:bg-red-500/20 text-red-400"
            >
              <Trash2 size={10} />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
