import { useEffect, useRef, useState, useCallback } from 'react'
import Editor, { type OnMount } from '@monaco-editor/react'
import { useEditorStore } from '../../stores/editor-store'
import { serializeProjectToXml } from '../../lib/xml/serializer'
import { parseXmlToProject } from '../../lib/xml/parser'
import { Code, X } from 'lucide-react'

interface XmlPreviewProps {
  visible: boolean
  onClose: () => void
}

export default function XmlPreview({ visible, onClose }: XmlPreviewProps) {
  const { project, loadProject, xmlSyncLock, setXmlSyncLock } = useEditorStore()
  const [xmlContent, setXmlContent] = useState('')
  const [parseError, setParseError] = useState<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const skipNextUpdate = useRef(false)

  // Canvas -> XML sync
  useEffect(() => {
    if (xmlSyncLock === 'xml') return
    if (skipNextUpdate.current) {
      skipNextUpdate.current = false
      return
    }
    const xml = serializeProjectToXml(project)
    setXmlContent(xml)
  }, [project, xmlSyncLock])

  // XML -> Canvas sync (debounced)
  const handleXmlChange = useCallback(
    (value: string | undefined) => {
      if (!value) return
      setXmlContent(value)
      setXmlSyncLock('xml')

      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        try {
          const newProject = parseXmlToProject(value)
          setParseError(null)
          skipNextUpdate.current = true
          loadProject(newProject)
        } catch (e: unknown) {
          setParseError(e instanceof Error ? e.message : String(e))
        }
        setXmlSyncLock(null)
      }, 500)
    },
    [loadProject, setXmlSyncLock],
  )

  const handleEditorMount: OnMount = (editor) => {
    editor.updateOptions({
      minimap: { enabled: false },
      fontSize: 12,
      lineNumbers: 'on',
      wordWrap: 'on',
      scrollBeyondLastLine: false,
    })
  }

  if (!visible) return null

  return (
    <div className="flex flex-col border-l border-[var(--border-color)] bg-[var(--bg-secondary)]" style={{ width: '400px' }}>
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-[var(--border-color)]">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
          <Code size={14} />
          XML Preview
        </div>
        <button onClick={onClose} className="p-0.5 rounded hover:bg-[var(--bg-tertiary)]">
          <X size={14} className="text-[var(--text-secondary)]" />
        </button>
      </div>

      {parseError && (
        <div className="px-3 py-1.5 bg-red-500/10 text-red-400 text-[10px] border-b border-red-500/20">
          {parseError}
        </div>
      )}

      <div className="flex-1">
        <Editor
          height="100%"
          language="xml"
          theme="vs-dark"
          value={xmlContent}
          onChange={handleXmlChange}
          onMount={handleEditorMount}
          options={{
            readOnly: false,
            minimap: { enabled: false },
            fontSize: 12,
            lineNumbers: 'on',
            wordWrap: 'on',
            scrollBeyondLastLine: false,
          }}
        />
      </div>
    </div>
  )
}
