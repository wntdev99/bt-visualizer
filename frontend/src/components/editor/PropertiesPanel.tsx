import { useEditorStore } from '../../stores/editor-store'
import { NODE_CATEGORY_COLORS } from '../../types/node-types'
import { Trash2, Plus } from 'lucide-react'

export default function PropertiesPanel() {
  const { project, activeTreeId, selectedNodeUid, updateNode, removeNode } = useEditorStore()

  if (!activeTreeId || !selectedNodeUid) {
    return (
      <div className="w-64 border-l border-[var(--border-color)] bg-[var(--bg-secondary)] flex items-center justify-center text-xs text-[var(--text-secondary)] p-4">
        Select a node to edit its properties
      </div>
    )
  }

  const tree = project.trees[activeTreeId]
  if (!tree) return null

  const node = tree.nodes[selectedNodeUid]
  if (!node) return null

  const catColor = NODE_CATEGORY_COLORS[node.category] || '#6b7280'

  const handleNameChange = (value: string) => {
    updateNode(activeTreeId, selectedNodeUid, { instanceName: value || undefined })
  }

  const handlePortChange = (index: number, field: 'name' | 'value', value: string) => {
    const newPorts = [...node.ports]
    newPorts[index] = { ...newPorts[index], [field]: value }
    updateNode(activeTreeId, selectedNodeUid, { ports: newPorts })
  }

  const handleAddPort = () => {
    updateNode(activeTreeId, selectedNodeUid, {
      ports: [...node.ports, { name: 'new_port', value: '' }],
    })
  }

  const handleRemovePort = (index: number) => {
    const newPorts = node.ports.filter((_, i) => i !== index)
    updateNode(activeTreeId, selectedNodeUid, { ports: newPorts })
  }

  const handleDelete = () => {
    if (node.parentUid) {
      removeNode(activeTreeId, selectedNodeUid)
    }
  }

  return (
    <div className="w-64 border-l border-[var(--border-color)] bg-[var(--bg-secondary)] flex flex-col shrink-0 overflow-hidden">
      {/* Header */}
      <div className="p-3 border-b border-[var(--border-color)]">
        <div className="flex items-center gap-2">
          <span
            className="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
            style={{ backgroundColor: `${catColor}30`, color: catColor }}
          >
            {node.category}
          </span>
          <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
            {node.registrationName}
          </span>
        </div>
      </div>

      {/* Properties */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Instance Name */}
        <div>
          <label className="block text-[10px] uppercase font-semibold text-[var(--text-secondary)] tracking-wider mb-1">
            Instance Name
          </label>
          <input
            type="text"
            value={node.instanceName || ''}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="(optional)"
            className="w-full px-2 py-1 text-xs bg-[var(--bg-primary)] border border-[var(--border-color)] rounded text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          />
        </div>

        {/* UID */}
        <div>
          <label className="block text-[10px] uppercase font-semibold text-[var(--text-secondary)] tracking-wider mb-1">
            UID
          </label>
          <div className="text-xs text-[var(--text-secondary)] font-mono">{node.uid}</div>
        </div>

        {/* Ports */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[10px] uppercase font-semibold text-[var(--text-secondary)] tracking-wider">
              Ports
            </label>
            <button
              onClick={handleAddPort}
              className="p-0.5 rounded hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
            >
              <Plus size={12} />
            </button>
          </div>
          {node.ports.map((port, i) => (
            <div key={i} className="flex gap-1 mb-1.5">
              <input
                type="text"
                value={port.name}
                onChange={(e) => handlePortChange(i, 'name', e.target.value)}
                className="w-20 px-1.5 py-0.5 text-[11px] bg-[var(--bg-primary)] border border-[var(--border-color)] rounded text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
              <input
                type="text"
                value={port.value}
                onChange={(e) => handlePortChange(i, 'value', e.target.value)}
                placeholder="{key} or value"
                className="flex-1 px-1.5 py-0.5 text-[11px] bg-[var(--bg-primary)] border border-[var(--border-color)] rounded text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
              <button
                onClick={() => handleRemovePort(i)}
                className="p-0.5 rounded hover:bg-red-500/20 text-red-400"
              >
                <Trash2 size={11} />
              </button>
            </div>
          ))}
        </div>

        {/* Children info */}
        <div>
          <label className="block text-[10px] uppercase font-semibold text-[var(--text-secondary)] tracking-wider mb-1">
            Children ({node.children.length})
          </label>
          {node.children.map((cuid) => {
            const child = tree.nodes[cuid]
            return (
              <div key={cuid} className="text-xs text-[var(--text-secondary)] truncate">
                {child?.registrationName || cuid}
              </div>
            )
          })}
        </div>
      </div>

      {/* Delete button */}
      {node.parentUid && (
        <div className="p-3 border-t border-[var(--border-color)]">
          <button
            onClick={handleDelete}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
          >
            <Trash2 size={12} />
            Delete Node
          </button>
        </div>
      )}
    </div>
  )
}
