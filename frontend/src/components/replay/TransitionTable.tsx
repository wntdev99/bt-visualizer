import { useState, useMemo } from 'react'
import { useReplayStore } from '../../stores/replay-store'
import { NODE_STATUS_COLORS } from '../../types/node-types'
import { Download, Filter } from 'lucide-react'

export default function TransitionTable() {
  const { transitions, timeRange } = useReplayStore()
  const [nameFilter, setNameFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('')

  const filtered = useMemo(() => {
    return transitions.filter((t) => {
      if (t.timestamp < timeRange[0] || t.timestamp > timeRange[1]) return false
      if (nameFilter && !t.nodeUid.includes(nameFilter)) return false
      if (statusFilter && t.newStatus !== statusFilter) return false
      return true
    })
  }, [transitions, timeRange, nameFilter, statusFilter])

  // Statistics
  const stats = useMemo(() => {
    const nodeStats: Record<string, { running: number; count: number; lastRunStart: number }> = {}

    for (const t of filtered) {
      if (!nodeStats[t.nodeUid]) {
        nodeStats[t.nodeUid] = { running: 0, count: 0, lastRunStart: 0 }
      }
      nodeStats[t.nodeUid].count++
      if (t.newStatus === 'RUNNING') {
        nodeStats[t.nodeUid].lastRunStart = t.timestamp
      } else if (nodeStats[t.nodeUid].lastRunStart > 0) {
        nodeStats[t.nodeUid].running += t.timestamp - nodeStats[t.nodeUid].lastRunStart
        nodeStats[t.nodeUid].lastRunStart = 0
      }
    }

    return nodeStats
  }, [filtered])

  const handleExport = () => {
    const data = {
      transitions: filtered.map((t) => ({
        timestamp: t.timestamp,
        nodeUid: t.nodeUid,
        status: t.newStatus,
      })),
      statistics: Object.entries(stats).map(([uid, s]) => ({
        nodeUid: uid,
        transitionCount: s.count,
        totalRunningTimeUs: s.running,
      })),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'transitions.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Filters */}
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-[var(--border-color)]">
        <Filter size={12} className="text-[var(--text-secondary)]" />
        <input
          type="text"
          value={nameFilter}
          onChange={(e) => setNameFilter(e.target.value)}
          placeholder="Filter by node..."
          className="flex-1 px-2 py-0.5 text-xs bg-[var(--bg-primary)] border border-[var(--border-color)] rounded text-[var(--text-primary)] outline-none"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2 py-0.5 text-xs bg-[var(--bg-primary)] border border-[var(--border-color)] rounded text-[var(--text-primary)] outline-none"
        >
          <option value="">All</option>
          <option value="RUNNING">RUNNING</option>
          <option value="SUCCESS">SUCCESS</option>
          <option value="FAILURE">FAILURE</option>
          <option value="IDLE">IDLE</option>
        </select>
        <button
          onClick={handleExport}
          className="p-1 rounded hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
          title="Export to JSON"
        >
          <Download size={12} />
        </button>
        <span className="text-[10px] text-[var(--text-secondary)]">{filtered.length} entries</span>
      </div>

      {/* Statistics summary */}
      {Object.keys(stats).length > 0 && (
        <div className="px-3 py-1.5 border-b border-[var(--border-color)] flex gap-3 overflow-x-auto">
          {Object.entries(stats).map(([uid, s]) => (
            <div key={uid} className="text-[10px] text-[var(--text-secondary)] whitespace-nowrap">
              <span className="font-mono text-[var(--text-primary)]">{uid}</span>
              <span className="mx-1">:</span>
              <span>{s.count} transitions</span>
              {s.running > 0 && (
                <span className="text-yellow-400 ml-1">
                  {(s.running / 1_000_000).toFixed(3)}s running
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Table */}
      <div className="flex-1 overflow-y-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-[var(--bg-secondary)]">
            <tr className="border-b border-[var(--border-color)]">
              <th className="text-left px-3 py-1 text-[var(--text-secondary)] font-medium w-24">Time</th>
              <th className="text-left px-3 py-1 text-[var(--text-secondary)] font-medium">Node</th>
              <th className="text-left px-3 py-1 text-[var(--text-secondary)] font-medium w-20">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 500).map((t, i) => (
              <tr key={i} className="border-b border-[var(--border-color)]/30 hover:bg-[var(--bg-tertiary)]">
                <td className="px-3 py-0.5 font-mono text-[var(--text-secondary)]">
                  {(t.timestamp / 1_000_000).toFixed(4)}s
                </td>
                <td className="px-3 py-0.5 font-mono text-[var(--text-primary)]">{t.nodeUid}</td>
                <td className="px-3 py-0.5">
                  <span
                    className="px-1.5 py-0.5 rounded text-[9px] font-bold text-white"
                    style={{ backgroundColor: NODE_STATUS_COLORS[t.newStatus] || '#6b7280' }}
                  >
                    {t.newStatus}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length > 500 && (
          <div className="p-2 text-center text-[10px] text-[var(--text-secondary)]">
            Showing 500 of {filtered.length} entries
          </div>
        )}
      </div>
    </div>
  )
}
