import { useState, useCallback, useEffect, useRef } from 'react'
import { useEditorStore } from '../../stores/editor-store'
import { NODE_CATEGORY_COLORS } from '../../types/node-types'
import { Search, X } from 'lucide-react'

interface NodeSearchProps {
  visible: boolean
  onClose: () => void
}

export default function NodeSearch({ visible, onClose }: NodeSearchProps) {
  const { project, activeTreeId, selectNode } = useEditorStore()
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (visible) {
      inputRef.current?.focus()
      setQuery('')
    }
  }, [visible])

  // Keyboard shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'f') {
        e.preventDefault()
        if (!visible) {
          // Parent will handle showing
        }
      }
      if (e.key === 'Escape' && visible) {
        onClose()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [visible, onClose])

  const tree = activeTreeId ? project.trees[activeTreeId] : null
  const allNodes = tree ? Object.values(tree.nodes) : []

  const filtered = query.trim()
    ? allNodes.filter((n) => {
        const q = query.toLowerCase()
        return (
          n.registrationName.toLowerCase().includes(q) ||
          (n.instanceName?.toLowerCase().includes(q) ?? false) ||
          n.category.toLowerCase().includes(q) ||
          n.uid.toLowerCase().includes(q)
        )
      })
    : allNodes

  const handleSelect = useCallback(
    (uid: string) => {
      selectNode(uid)
      onClose()
    },
    [selectNode, onClose],
  )

  if (!visible) return null

  return (
    <div className="absolute top-12 left-1/2 -translate-x-1/2 z-50 w-96 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg shadow-2xl overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-[var(--border-color)]">
        <Search size={14} className="text-[var(--text-secondary)]" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search nodes by name, type, or UID..."
          className="flex-1 bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-secondary)]/50"
        />
        <button onClick={onClose} className="p-0.5 hover:bg-[var(--bg-tertiary)] rounded">
          <X size={14} className="text-[var(--text-secondary)]" />
        </button>
      </div>

      <div className="max-h-64 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="p-4 text-center text-xs text-[var(--text-secondary)]">
            No nodes found
          </div>
        ) : (
          filtered.map((node) => (
            <button
              key={node.uid}
              onClick={() => handleSelect(node.uid)}
              className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-[var(--bg-tertiary)] transition-colors"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: NODE_CATEGORY_COLORS[node.category] }}
              />
              <div className="flex-1 min-w-0">
                <div className="text-sm text-[var(--text-primary)] truncate">
                  {node.registrationName}
                </div>
                <div className="text-[10px] text-[var(--text-secondary)] truncate">
                  {node.instanceName ? `${node.instanceName} · ` : ''}{node.category} · {node.uid}
                </div>
              </div>
            </button>
          ))
        )}
      </div>

      <div className="px-3 py-1.5 border-t border-[var(--border-color)] text-[10px] text-[var(--text-secondary)]">
        {filtered.length} of {allNodes.length} nodes
      </div>
    </div>
  )
}
