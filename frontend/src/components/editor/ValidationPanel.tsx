import { useMemo } from 'react'
import { useEditorStore } from '../../stores/editor-store'
import { validateProject, type ValidationError } from '../../lib/tree/validation'
import { AlertTriangle, XCircle, CheckCircle } from 'lucide-react'

interface ValidationPanelProps {
  visible: boolean
  onClose: () => void
}

export default function ValidationPanel({ visible, onClose }: ValidationPanelProps) {
  const { project, selectNode, setActiveTree } = useEditorStore()

  const errors = useMemo(() => validateProject(project), [project])

  if (!visible) return null

  const errorCount = errors.filter((e) => e.severity === 'error').length
  const warningCount = errors.filter((e) => e.severity === 'warning').length

  return (
    <div className="h-48 border-t border-[var(--border-color)] bg-[var(--bg-secondary)] flex flex-col shrink-0">
      <div className="flex items-center gap-3 px-3 py-1.5 border-b border-[var(--border-color)]">
        <span className="text-xs font-semibold text-[var(--text-secondary)]">Validation</span>
        {errors.length === 0 ? (
          <span className="flex items-center gap-1 text-[10px] text-green-400">
            <CheckCircle size={12} /> All clear
          </span>
        ) : (
          <>
            {errorCount > 0 && (
              <span className="flex items-center gap-1 text-[10px] text-red-400">
                <XCircle size={12} /> {errorCount} errors
              </span>
            )}
            {warningCount > 0 && (
              <span className="flex items-center gap-1 text-[10px] text-yellow-400">
                <AlertTriangle size={12} /> {warningCount} warnings
              </span>
            )}
          </>
        )}
        <button
          onClick={onClose}
          className="ml-auto text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          Close
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {errors.map((err, i) => (
          <button
            key={i}
            onClick={() => {
              if (err.treeId) setActiveTree(err.treeId)
              if (err.nodeUid) selectNode(err.nodeUid)
            }}
            className="w-full flex items-start gap-2 px-3 py-1.5 text-left hover:bg-[var(--bg-tertiary)] text-xs"
          >
            {err.severity === 'error' ? (
              <XCircle size={12} className="text-red-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle size={12} className="text-yellow-400 shrink-0 mt-0.5" />
            )}
            <div>
              <span className="text-[var(--text-primary)]">{err.message}</span>
              {err.treeId && (
                <span className="text-[var(--text-secondary)] ml-2">
                  [{err.treeId}{err.nodeUid ? `:${err.nodeUid}` : ''}]
                </span>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
