import { useMonitorStore } from '../../stores/monitor-store'
import { Database } from 'lucide-react'

export default function BlackboardViewer() {
  const blackboard = useMonitorStore((s) => s.blackboard)

  const entries = Object.entries(blackboard)

  return (
    <div className="border-t border-[var(--border-color)]">
      <div className="flex items-center gap-1.5 px-3 py-1.5 border-b border-[var(--border-color)]">
        <Database size={12} className="text-[var(--text-secondary)]" />
        <span className="text-xs font-semibold text-[var(--text-secondary)]">
          Blackboard ({entries.length})
        </span>
      </div>
      <div className="max-h-48 overflow-y-auto">
        {entries.length === 0 ? (
          <div className="p-3 text-xs text-[var(--text-secondary)] text-center">
            No blackboard entries
          </div>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--border-color)]">
                <th className="text-left px-3 py-1 text-[var(--text-secondary)] font-medium">Key</th>
                <th className="text-left px-3 py-1 text-[var(--text-secondary)] font-medium">Value</th>
              </tr>
            </thead>
            <tbody>
              {entries.map(([key, value]) => (
                <tr key={key} className="border-b border-[var(--border-color)]/50 hover:bg-[var(--bg-tertiary)]">
                  <td className="px-3 py-1 font-mono text-[var(--accent)]">{key}</td>
                  <td className="px-3 py-1 font-mono text-[var(--text-primary)] truncate max-w-[200px]">
                    {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
