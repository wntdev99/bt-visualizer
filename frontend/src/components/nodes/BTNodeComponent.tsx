/**
 * Universal BT node component for React Flow.
 * Renders differently based on node category with status color overlay.
 */
import { Handle, Position, type NodeProps, type Node } from '@xyflow/react'
import { NODE_CATEGORY_COLORS, NODE_STATUS_COLORS, type NodeCategory, type NodeStatus } from '../../types/node-types'

export interface BTNodeData {
  registrationName: string
  instanceName?: string
  category: NodeCategory
  status?: NodeStatus
  ports: { name: string; value: string }[]
  hasChildren: boolean
  isRoot: boolean
  selected?: boolean
  [key: string]: unknown
}

export type BTFlowNode = Node<BTNodeData, 'btNode'>

const CATEGORY_ICONS: Record<NodeCategory, string> = {
  Control: '\u2192',    // →
  Decorator: '\u25C7',  // ◇
  Action: '\u25A0',     // ■
  Condition: '\u003F',  // ?
  SubTree: '\u25B6',    // ▶
}

const CATEGORY_SHAPES: Record<NodeCategory, string> = {
  Control: 'rounded-lg',
  Decorator: 'rounded-xl',
  Action: 'rounded-md',
  Condition: 'rounded-full',
  SubTree: 'rounded-lg border-dashed',
}

export default function BTNodeComponent({ data, selected }: NodeProps<BTFlowNode>) {
  const {
    registrationName,
    instanceName,
    category,
    status,
    hasChildren,
    isRoot,
  } = data

  const catColor = NODE_CATEGORY_COLORS[category] || '#6b7280'
  const statusColor = status ? NODE_STATUS_COLORS[status] : undefined
  const shape = CATEGORY_SHAPES[category] || 'rounded-md'
  const icon = CATEGORY_ICONS[category] || ''

  const borderColor = statusColor || catColor
  const bgOpacity = status && status !== 'IDLE' ? '30' : '15'

  return (
    <div
      className={`${shape} border-2 min-w-[180px] transition-all duration-200`}
      style={{
        borderColor,
        backgroundColor: `${catColor}${bgOpacity}`,
        boxShadow: selected ? `0 0 0 2px ${catColor}60` : undefined,
      }}
    >
      {/* Input handle (top) */}
      {!isRoot && (
        <Handle
          type="target"
          position={Position.Top}
          className="!w-3 !h-3 !border-2"
          style={{ backgroundColor: catColor, borderColor: catColor }}
        />
      )}

      {/* Header */}
      <div
        className="px-3 py-1.5 flex items-center gap-2 text-xs font-bold border-b"
        style={{ borderColor: `${catColor}40`, color: catColor }}
      >
        <span>{icon}</span>
        <span className="uppercase tracking-wider text-[10px]">{category}</span>
        {status && status !== 'IDLE' && (
          <span
            className="ml-auto px-1.5 py-0.5 rounded text-[9px] font-semibold"
            style={{ backgroundColor: statusColor, color: '#fff' }}
          >
            {status}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="px-3 py-2">
        <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
          {registrationName}
        </div>
        {instanceName && (
          <div className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
            {instanceName}
          </div>
        )}
      </div>

      {/* Output handle (bottom) */}
      {hasChildren && (
        <Handle
          type="source"
          position={Position.Bottom}
          className="!w-3 !h-3 !border-2"
          style={{ backgroundColor: catColor, borderColor: catColor }}
        />
      )}
    </div>
  )
}
