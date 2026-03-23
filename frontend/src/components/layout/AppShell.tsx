import TopBar from './TopBar'
import Sidebar from './Sidebar'
import StatusBar from './StatusBar'
import { useAppStore } from '../../stores/app-store'
import EditorView from '../editor/EditorView'
import MonitorView from '../monitor/MonitorView'
import ReplayView from '../replay/ReplayView'

export default function AppShell() {
  const mode = useAppStore((s) => s.mode)

  return (
    <div className="h-full flex flex-col">
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <div className="flex-1 overflow-hidden">
          {mode === 'editor' && <EditorView />}
          {mode === 'monitor' && <MonitorView />}
          {mode === 'replay' && <ReplayView />}
        </div>
      </div>
      <StatusBar />
    </div>
  )
}
