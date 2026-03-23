import { useEditorStore, generateUid } from '../../stores/editor-store'
import { useEffect, useState, useCallback, useRef } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import TreeCanvas from './TreeCanvas'
import NodePalette from './NodePalette'
import PropertiesPanel from './PropertiesPanel'
import XmlPreview from './XmlPreview'
import NodeSearch from './NodeSearch'
import ValidationPanel from './ValidationPanel'
import Nav2ExampleBrowser from './Nav2ExampleBrowser'
import { Code, Upload, Download, Search, AlertTriangle, Undo2, Redo2, Navigation } from 'lucide-react'
import { parseXmlToProject } from '../../lib/xml/parser'
import { serializeProjectToXml } from '../../lib/xml/serializer'
import type { NodeCategory } from '../../types/node-types'
import type { BTNode } from '../../types/tree-model'

export default function EditorView() {
  const { project, activeTreeId, addTree, selectNode, addNode, loadProject } = useEditorStore()
  const { undo, redo } = useEditorStore.temporal.getState()
  const [xmlVisible, setXmlVisible] = useState(false)
  const [searchVisible, setSearchVisible] = useState(false)
  const [validationVisible, setValidationVisible] = useState(false)
  const [nav2BrowserVisible, setNav2BrowserVisible] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo() }
      if (e.ctrlKey && e.key === 'y') { e.preventDefault(); redo() }
      if (e.ctrlKey && e.shiftKey && e.key === 'Z') { e.preventDefault(); redo() }
      if (e.ctrlKey && e.key === 'f') { e.preventDefault(); setSearchVisible(true) }
      if (e.key === 'Delete') {
        const { selectedNodeUid, activeTreeId: tid } = useEditorStore.getState()
        if (selectedNodeUid && tid) {
          const node = useEditorStore.getState().project.trees[tid]?.nodes[selectedNodeUid]
          if (node?.parentUid) {
            useEditorStore.getState().removeNode(tid, selectedNodeUid)
          }
        }
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [undo, redo])

  useEffect(() => {
    if (Object.keys(project.trees).length === 0) {
      addTree('MainTree')
    }
  }, [])

  const handleNodeSelect = useCallback(
    (uid: string | null) => {
      selectNode(uid)
    },
    [selectNode],
  )

  const handleDrop = useCallback(
    (category: NodeCategory, registrationName: string, parentUid: string) => {
      if (!activeTreeId) return
      const uid = generateUid()
      const canHaveChildren = category === 'Control' || category === 'Decorator' || category === 'SubTree'
      const newNode: BTNode = {
        uid,
        registrationName,
        category,
        ports: [],
        children: [],
        parentUid,
      }
      addNode(activeTreeId, newNode, parentUid)
      selectNode(uid)
    },
    [activeTreeId, addNode, selectNode],
  )

  const handleImport = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const handleFileLoad = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = (ev) => {
        try {
          const xml = ev.target?.result as string
          const newProject = parseXmlToProject(xml)
          loadProject(newProject)
        } catch (err) {
          console.error('Failed to parse XML:', err)
        }
      }
      reader.readAsText(file)
      e.target.value = ''
    },
    [loadProject],
  )

  const handleExport = useCallback(() => {
    const xml = serializeProjectToXml(project)
    const blob = new Blob([xml], { type: 'application/xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${activeTreeId || 'behavior_tree'}.xml`
    a.click()
    URL.revokeObjectURL(url)
  }, [project, activeTreeId])

  if (!activeTreeId || !project.trees[activeTreeId]) {
    return (
      <div className="h-full flex items-center justify-center text-[var(--text-secondary)]">
        <p>Select or create a tree to start editing</p>
      </div>
    )
  }

  const tree = project.trees[activeTreeId]

  return (
    <div className="h-full flex flex-col">
      {/* Toolbar */}
      <div className="flex items-center gap-1 px-2 py-1 border-b border-[var(--border-color)] bg-[var(--bg-secondary)]">
        <button onClick={() => undo()} className="p-1 rounded text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]" title="Undo (Ctrl+Z)">
          <Undo2 size={14} />
        </button>
        <button onClick={() => redo()} className="p-1 rounded text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]" title="Redo (Ctrl+Y)">
          <Redo2 size={14} />
        </button>
        <div className="w-px h-4 bg-[var(--border-color)] mx-1" />
        <button
          onClick={() => setXmlVisible(!xmlVisible)}
          className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors ${
            xmlVisible ? 'bg-[var(--accent)]/20 text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]'
          }`}
        >
          <Code size={14} />
          XML
        </button>
        <button
          onClick={() => setSearchVisible(true)}
          className="flex items-center gap-1.5 px-2 py-1 rounded text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]"
        >
          <Search size={14} />
          Search
        </button>
        <button
          onClick={() => setValidationVisible(!validationVisible)}
          className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors ${
            validationVisible ? 'bg-yellow-500/20 text-yellow-400' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]'
          }`}
        >
          <AlertTriangle size={14} />
          Validate
        </button>
        <button
          onClick={() => setNav2BrowserVisible(!nav2BrowserVisible)}
          className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors ${
            nav2BrowserVisible ? 'bg-blue-500/20 text-blue-400' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]'
          }`}
        >
          <Navigation size={14} />
          Nav2
        </button>
        <div className="w-px h-4 bg-[var(--border-color)] mx-1" />
        <button
          onClick={handleImport}
          className="flex items-center gap-1.5 px-2 py-1 rounded text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]"
        >
          <Upload size={14} />
          Import
        </button>
        <button
          onClick={handleExport}
          className="flex items-center gap-1.5 px-2 py-1 rounded text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]"
        >
          <Download size={14} />
          Export
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".xml"
          onChange={handleFileLoad}
          className="hidden"
        />
      </div>

      {/* Main editor area */}
      <div className="flex-1 flex overflow-hidden relative">
        <NodePalette />
        <div className="flex-1 relative">
          <ReactFlowProvider>
            <TreeCanvas
              tree={tree}
              onNodeSelect={handleNodeSelect}
              onDrop={handleDrop}
            />
          </ReactFlowProvider>
          <NodeSearch visible={searchVisible} onClose={() => setSearchVisible(false)} />
          <Nav2ExampleBrowser visible={nav2BrowserVisible} onClose={() => setNav2BrowserVisible(false)} />
        </div>
        <PropertiesPanel />
        <XmlPreview visible={xmlVisible} onClose={() => setXmlVisible(false)} />
      </div>
      <ValidationPanel visible={validationVisible} onClose={() => setValidationVisible(false)} />
    </div>
  )
}
