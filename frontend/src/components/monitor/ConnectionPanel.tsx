import { useState } from 'react'
import { useMonitorStore, type TransportType } from '../../stores/monitor-store'
import { useMonitor } from '../../hooks/useMonitor'
import { Plug, Unplug } from 'lucide-react'

const inputCls = "w-full px-2 py-1 text-xs bg-[var(--bg-primary)] border border-[var(--border-color)] rounded text-[var(--text-primary)] outline-none focus:border-[var(--accent)] disabled:opacity-50"

export default function ConnectionPanel() {
  const {
    connected, transport, setTransport,
    host, serverPort, publisherPort, setConnection,
    btLogTopic, btStatusTopic, btXmlPath,
    zenohLocator, zenohBtLogKey,
  } = useMonitorStore()
  const { connect, disconnect } = useMonitor()

  const [inputHost, setInputHost] = useState(host)
  const [inputServerPort, setInputServerPort] = useState(String(serverPort))
  const [inputPubPort, setInputPubPort] = useState(String(publisherPort))
  const [inputBtLogTopic, setInputBtLogTopic] = useState(btLogTopic)
  const [inputBtStatusTopic, setInputBtStatusTopic] = useState(btStatusTopic)
  const [inputBtXmlPath, setInputBtXmlPath] = useState(btXmlPath)
  const [inputZenohLocator, setInputZenohLocator] = useState(zenohLocator)
  const [inputZenohKey, setInputZenohKey] = useState(zenohBtLogKey)

  const handleConnect = () => {
    if (transport === 'zmq') {
      const sp = parseInt(inputServerPort) || 1667
      const pp = parseInt(inputPubPort) || 1668
      setConnection(inputHost, sp, pp)
      connect({ transport, host: inputHost, serverPort: sp, publisherPort: pp })
    } else if (transport === 'ros2') {
      connect({
        transport,
        btLogTopic: inputBtLogTopic,
        btStatusTopic: inputBtStatusTopic,
        btXmlPath: inputBtXmlPath,
      })
    } else if (transport === 'zenoh') {
      connect({
        transport,
        locator: inputZenohLocator,
        btLogKey: inputZenohKey,
      })
    }
  }

  return (
    <div className="p-3 border-b border-[var(--border-color)] space-y-2">
      <h3 className="text-xs font-semibold uppercase text-[var(--text-secondary)] tracking-wider">
        Connection
      </h3>

      {/* Transport selector */}
      <div className="flex gap-0.5 bg-[var(--bg-primary)] rounded p-0.5">
        {(['zmq', 'ros2', 'zenoh'] as TransportType[]).map((t) => (
          <button
            key={t}
            onClick={() => !connected && setTransport(t)}
            disabled={connected}
            className={`flex-1 px-2 py-1 rounded text-[10px] font-semibold uppercase transition-colors disabled:cursor-not-allowed ${
              transport === t
                ? 'bg-[var(--accent)] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Transport-specific fields */}
      <div className="space-y-1.5">
        {transport === 'zmq' && (
          <>
            <input type="text" value={inputHost} onChange={(e) => setInputHost(e.target.value)}
              placeholder="Host" disabled={connected} className={inputCls} />
            <div className="flex gap-1.5">
              <input type="text" value={inputServerPort} onChange={(e) => setInputServerPort(e.target.value)}
                placeholder="Server port" disabled={connected} className={inputCls} />
              <input type="text" value={inputPubPort} onChange={(e) => setInputPubPort(e.target.value)}
                placeholder="PUB port" disabled={connected} className={inputCls} />
            </div>
          </>
        )}
        {transport === 'ros2' && (
          <>
            <input type="text" value={inputBtLogTopic} onChange={(e) => setInputBtLogTopic(e.target.value)}
              placeholder="BT Log Topic" disabled={connected} className={inputCls} />
            <input type="text" value={inputBtStatusTopic} onChange={(e) => setInputBtStatusTopic(e.target.value)}
              placeholder="BT Status Topic" disabled={connected} className={inputCls} />
            <input type="text" value={inputBtXmlPath} onChange={(e) => setInputBtXmlPath(e.target.value)}
              placeholder="BT XML path (optional)" disabled={connected} className={inputCls} />
          </>
        )}
        {transport === 'zenoh' && (
          <>
            <input type="text" value={inputZenohLocator} onChange={(e) => setInputZenohLocator(e.target.value)}
              placeholder="Zenoh locator" disabled={connected} className={inputCls} />
            <input type="text" value={inputZenohKey} onChange={(e) => setInputZenohKey(e.target.value)}
              placeholder="BT Log key expression" disabled={connected} className={inputCls} />
          </>
        )}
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
