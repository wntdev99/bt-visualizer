import { useAppStore } from '../../stores/app-store'
import { useEditorStore } from '../../stores/editor-store'
import { Plus, FileText, Trash2 } from 'lucide-react'
import { useState } from 'react'

export default function Sidebar() {
  const { sidebarOpen, mode } = useAppStore()
  const { project, activeTreeId, setActiveTree, addTree, removeTree } = useEditorStore()
  const [newTreeName, setNewTreeName] = useState('')

  if (!sidebarOpen) return null

  const treeIds = Object.keys(project.trees)

  const handleAddTree = () => {
    const name = newTreeName.trim() || `Tree_${treeIds.length + 1}`
    addTree(name)
    setNewTreeName('')
  }

  return (
    <div className="w-56 border-r border-[var(--border-color)] bg-[var(--bg-secondary)] flex flex-col shrink-0 overflow-hidden">
      <div className="p-3 border-b border-[var(--border-color)]">
        <h3 className="text-xs font-semibold uppercase text-[var(--text-secondary)] tracking-wider">
          {mode === 'editor' ? 'Project Trees' : mode === 'monitor' ? 'Monitor' : 'Replay'}
        </h3>
      </div>

      {mode === 'editor' && (
        <>
          <div className="flex-1 overflow-y-auto">
            {treeIds.map((id) => (
              <div
                key={id}
                className={`flex items-center gap-2 px-3 py-2 cursor-pointer text-sm group ${
                  activeTreeId === id
                    ? 'bg-[var(--accent)]/20 text-[var(--accent)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]'
                }`}
                onClick={() => setActiveTree(id)}
              >
                <FileText size={14} />
                <span className="flex-1 truncate">{id}</span>
                {treeIds.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      removeTree(id)
                    }}
                    className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-red-400"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="p-2 border-t border-[var(--border-color)]">
            <div className="flex gap-1">
              <input
                type="text"
                placeholder="New tree name..."
                value={newTreeName}
                onChange={(e) => setNewTreeName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddTree()}
                className="flex-1 px-2 py-1 text-xs bg-[var(--bg-primary)] border border-[var(--border-color)] rounded text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/50 outline-none focus:border-[var(--accent)]"
              />
              <button
                onClick={handleAddTree}
                className="p-1 rounded bg-[var(--accent)] text-white hover:bg-[var(--accent)]/80"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
