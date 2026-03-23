import { useAppStore, type AppMode } from '../../stores/app-store'
import { PanelLeft, TreeDeciduous, Monitor, Play } from 'lucide-react'

const modes: { key: AppMode; label: string; icon: React.ReactNode }[] = [
  { key: 'editor', label: 'Editor', icon: <TreeDeciduous size={16} /> },
  { key: 'monitor', label: 'Monitor', icon: <Monitor size={16} /> },
  { key: 'replay', label: 'Replay', icon: <Play size={16} /> },
]

export default function TopBar() {
  const { mode, setMode, toggleSidebar } = useAppStore()

  return (
    <div className="h-10 flex items-center border-b border-[var(--border-color)] bg-[var(--bg-secondary)] px-2 gap-2 shrink-0">
      <button
        onClick={toggleSidebar}
        className="p-1.5 rounded hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
      >
        <PanelLeft size={18} />
      </button>

      <div className="flex items-center gap-0.5 bg-[var(--bg-primary)] rounded-md p-0.5">
        {modes.map(({ key, label, icon }) => (
          <button
            key={key}
            onClick={() => setMode(key)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-sm font-medium transition-colors ${
              mode === key
                ? 'bg-[var(--accent)] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1" />

      <span className="text-xs text-[var(--text-secondary)] font-mono">
        BT Visualizer
      </span>
    </div>
  )
}
