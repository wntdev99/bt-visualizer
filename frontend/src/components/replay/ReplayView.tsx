import { useMemo, useRef, useCallback, useState } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import { useReplayStore } from '../../stores/replay-store'
import { useReplay } from '../../hooks/useReplay'
import TreeCanvas from '../editor/TreeCanvas'
import Timeline from './Timeline'
import PlaybackControls from './PlaybackControls'
import TransitionTable from './TransitionTable'
import { parseXmlToTree } from '../../lib/xml/parser'
import { Upload, Table } from 'lucide-react'

export default function ReplayView() {
  const { loaded, treeXml, nodeStatuses } = useReplayStore()
  const { loadLogFile } = useReplay()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [showTable, setShowTable] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const tree = useMemo(() => {
    if (!treeXml) return null
    try {
      return parseXmlToTree(treeXml)
    } catch {
      return null
    }
  }, [treeXml])

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setLoadError(null)
    try {
      await loadLogFile(file)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : String(err))
    }
    e.target.value = ''
  }, [loadLogFile])

  if (!loaded) {
    return (
      <div className="h-full flex items-center justify-center text-[var(--text-secondary)]">
        <div className="text-center">
          <p className="text-lg mb-4">Replay Mode</p>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2 mx-auto rounded-lg bg-[var(--accent)]/10 text-[var(--accent)] hover:bg-[var(--accent)]/20 transition-colors"
          >
            <Upload size={16} />
            Load Log File (.btlog or .db3)
          </button>
          {loadError && (
            <p className="mt-3 text-sm text-red-400">{loadError}</p>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".btlog,.db3"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Toolbar */}
      <div className="flex items-center gap-1 px-2 py-1 border-b border-[var(--border-color)] bg-[var(--bg-secondary)]">
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1.5 px-2 py-1 rounded text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]"
        >
          <Upload size={14} />
          Load
        </button>
        <button
          onClick={() => setShowTable(!showTable)}
          className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors ${
            showTable ? 'bg-[var(--accent)]/20 text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]'
          }`}
        >
          <Table size={14} />
          Transitions
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".btlog,.db3"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {/* Main area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Canvas */}
        <div className="flex-1 flex flex-col">
          <div className="flex-1">
            {tree ? (
              <ReactFlowProvider>
                <TreeCanvas tree={tree} statusMap={nodeStatuses} readOnly />
              </ReactFlowProvider>
            ) : (
              <div className="h-full flex items-center justify-center text-[var(--text-secondary)]">
                Failed to parse tree XML
              </div>
            )}
          </div>

          {/* Timeline + controls */}
          <div className="border-t border-[var(--border-color)] bg-[var(--bg-secondary)]">
            <Timeline />
            <PlaybackControls />
          </div>
        </div>

        {/* Transition table (right panel) */}
        {showTable && (
          <div className="w-96 border-l border-[var(--border-color)] bg-[var(--bg-secondary)]">
            <TransitionTable />
          </div>
        )}
      </div>
    </div>
  )
}
