import { useState } from 'react'
import { useMonitorStore } from '../../stores/monitor-store'
import { useMonitor } from '../../hooks/useMonitor'
import { Plug, Unplug } from 'lucide-react'

export default function ConnectionPanel() {
  const { connected, host, serverPort, publisherPort, setConnection } = useMonitorStore()
  const { connect, disconnect } = useMonitor()
  const [inputHost, setInputHost] = useState(host)
  const [inputServerPort, setInputServerPort] = useState(String(serverPort))
  const [inputPubPort, setInputPubPort] = useState(String(publisherPort))

  const handleConnect = () => {
    const sp = parseInt(inputServerPort) || 1667
    const pp = parseInt(inputPubPort) || 1668
    setConnection(inputHost, sp, pp)
    connect(inputHost, sp, pp)
  }

  return (
    <div className="p-3 border-b border-[var(--border-color)] space-y-2">
      <h3 className="text-xs font-semibold uppercase text-[var(--text-secondary)] tracking-wider">
        Connection
      </h3>
      <div className="space-y-1.5">
        <input
          type="text"
          value={inputHost}
          onChange={(e) => setInputHost(e.target.value)}
          placeholder="Host"
          disabled={connected}
          className="w-full px-2 py-1 text-xs bg-[var(--bg-primary)] border border-[var(--border-color)] rounded text-[var(--text-primary)] outline-none focus:border-[var(--accent)] disabled:opacity-50"
        />
        <div className="flex gap-1.5">
          <input
            type="text"
            value={inputServerPort}
            onChange={(e) => setInputServerPort(e.target.value)}
            placeholder="Server port"
            disabled={connected}
            className="flex-1 px-2 py-1 text-xs bg-[var(--bg-primary)] border border-[var(--border-color)] rounded text-[var(--text-primary)] outline-none focus:border-[var(--accent)] disabled:opacity-50"
          />
          <input
            type="text"
            value={inputPubPort}
            onChange={(e) => setInputPubPort(e.target.value)}
            placeholder="PUB port"
            disabled={connected}
            className="flex-1 px-2 py-1 text-xs bg-[var(--bg-primary)] border border-[var(--border-color)] rounded text-[var(--text-primary)] outline-none focus:border-[var(--accent)] disabled:opacity-50"
          />
        </div>
      </div>
      <button
        onClick={connected ? disconnect : handleConnect}
        className={`w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors ${
          connected
            ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
            : 'bg-green-500/10 text-green-400 hover:bg-green-500/20'
        }`}
      >
        {connected ? <Unplug size={12} /> : <Plug size={12} />}
        {connected ? 'Disconnect' : 'Connect'}
      </button>
    </div>
  )
}
