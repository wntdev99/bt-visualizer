import { useState, useEffect, useCallback } from 'react'
import { useEditorStore } from '../../stores/editor-store'
import { parseXmlToProject } from '../../lib/xml/parser'
import { Navigation, X, FileText } from 'lucide-react'

interface Nav2Example {
  name: string
  filename: string
}

interface Nav2ExampleBrowserProps {
  visible: boolean
  onClose: () => void
}

export default function Nav2ExampleBrowser({ visible, onClose }: Nav2ExampleBrowserProps) {
  const { loadProject } = useEditorStore()
  const [examples, setExamples] = useState<Nav2Example[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (visible && examples.length === 0) {
      fetch('/api/nav2/examples')
        .then((r) => r.json())
        .then((data) => setExamples(data.examples || []))
        .catch(() => setError('Failed to load Nav2 examples'))
    }
  }, [visible])

  const handleLoad = useCallback(
    async (filename: string) => {
      setLoading(true)
      setError(null)
      try {
        const resp = await fetch(`/api/nav2/examples/${filename}`)
        const data = await resp.json()
        const project = parseXmlToProject(data.content)
        loadProject(project)
        onClose()
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load example')
      } finally {
        setLoading(false)
      }
    },
    [loadProject, onClose],
  )

  if (!visible) return null

  return (
    <div className="absolute top-12 left-1/2 -translate-x-1/2 z-50 w-[500px] bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--border-color)]">
        <div className="flex items-center gap-2 text-sm font-semibold text-blue-400">
          <Navigation size={16} />
          Nav2 Example Behavior Trees
        </div>
        <button onClick={onClose} className="p-0.5 hover:bg-[var(--bg-tertiary)] rounded">
          <X size={14} className="text-[var(--text-secondary)]" />
        </button>
      </div>

      {error && (
        <div className="px-3 py-2 bg-red-500/10 text-red-400 text-xs">
          {error}
        </div>
      )}

      <div className="max-h-80 overflow-y-auto">
        {examples.length === 0 && !error ? (
          <div className="p-4 text-center text-xs text-[var(--text-secondary)]">
            Loading...
          </div>
        ) : (
          examples.map((ex) => (
            <button
              key={ex.filename}
              onClick={() => handleLoad(ex.filename)}
              disabled={loading}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left hover:bg-[var(--bg-tertiary)] transition-colors disabled:opacity-50 border-b border-[var(--border-color)]/30"
            >
              <FileText size={14} className="text-blue-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm text-[var(--text-primary)] truncate">{ex.name}</div>
                <div className="text-[10px] text-[var(--text-secondary)] font-mono truncate">{ex.filename}</div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  )
}
