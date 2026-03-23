import {
  NODE_CATEGORY_COLORS,
  BUILTIN_CONTROL_NODES,
  BUILTIN_DECORATOR_NODES,
  BUILTIN_ACTION_NODES,
  BUILTIN_CONDITION_NODES,
  type NodeCategory,
} from '../../types/node-types'
import { useEditorStore } from '../../stores/editor-store'
import { useState } from 'react'
import { ChevronDown, ChevronRight, Search } from 'lucide-react'

interface PaletteSection {
  category: NodeCategory
  nodes: readonly string[]
}

const sections: PaletteSection[] = [
  { category: 'Control', nodes: BUILTIN_CONTROL_NODES },
  { category: 'Decorator', nodes: BUILTIN_DECORATOR_NODES },
  { category: 'Action', nodes: BUILTIN_ACTION_NODES },
  { category: 'Condition', nodes: BUILTIN_CONDITION_NODES },
]

export default function NodePalette() {
  const { project } = useEditorStore()
  const [search, setSearch] = useState('')
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  const customNodes = Object.entries(project.nodesModel.nodeModels)

  const toggleSection = (cat: string) => {
    setCollapsed((c) => ({ ...c, [cat]: !c[cat] }))
  }

  const handleDragStart = (
    e: React.DragEvent,
    category: NodeCategory,
    registrationName: string,
  ) => {
    e.dataTransfer.setData(
      'application/bt-node',
      JSON.stringify({ category, registrationName }),
    )
    e.dataTransfer.effectAllowed = 'move'
  }

  const filteredSections = sections.map((s) => ({
    ...s,
    nodes: s.nodes.filter((n) =>
      n.toLowerCase().includes(search.toLowerCase()),
    ),
  }))

  return (
    <div className="w-52 border-r border-[var(--border-color)] bg-[var(--bg-secondary)] flex flex-col shrink-0 overflow-hidden">
      <div className="p-2 border-b border-[var(--border-color)]">
        <div className="flex items-center gap-1.5 px-2 py-1 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded text-xs">
          <Search size={12} className="text-[var(--text-secondary)]" />
          <input
            type="text"
            placeholder="Search nodes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent outline-none text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/50"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {filteredSections.map(({ category, nodes }) => (
          <div key={category}>
            <button
              onClick={() => toggleSection(category)}
              className="w-full flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider hover:bg-[var(--bg-tertiary)]"
              style={{ color: NODE_CATEGORY_COLORS[category] }}
            >
              {collapsed[category] ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
              {category}
              <span className="ml-auto text-[var(--text-secondary)] font-normal">
                {nodes.length}
              </span>
            </button>
            {!collapsed[category] &&
              nodes.map((name) => (
                <div
                  key={name}
                  draggable
                  onDragStart={(e) => handleDragStart(e, category, name)}
                  className="px-6 py-1 text-xs cursor-grab active:cursor-grabbing hover:bg-[var(--bg-tertiary)] text-[var(--text-primary)] truncate"
                >
                  {name}
                </div>
              ))}
          </div>
        ))}

        {/* Custom nodes from TreeNodesModel */}
        {customNodes.length > 0 && (
          <div>
            <button
              onClick={() => toggleSection('Custom')}
              className="w-full flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider hover:bg-[var(--bg-tertiary)] text-purple-400"
            >
              {collapsed['Custom'] ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
              Custom
              <span className="ml-auto text-[var(--text-secondary)] font-normal">
                {customNodes.length}
              </span>
            </button>
            {!collapsed['Custom'] &&
              customNodes
                .filter(([id]) => id.toLowerCase().includes(search.toLowerCase()))
                .map(([id, def]) => (
                  <div
                    key={id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, def.category, id)}
                    className="px-6 py-1 text-xs cursor-grab active:cursor-grabbing hover:bg-[var(--bg-tertiary)] text-[var(--text-primary)] truncate"
                  >
                    {id}
                  </div>
                ))}
          </div>
        )}
      </div>
    </div>
  )
}
