import { useReplayStore } from '../../stores/replay-store'
import { useReplay } from '../../hooks/useReplay'
import { Play, Pause, SkipBack, SkipForward, Rewind } from 'lucide-react'

const SPEEDS = [0.25, 0.5, 1, 2, 4]

export default function PlaybackControls() {
  const { playing, speed } = useReplayStore()
  const { setPlaying, setSpeed, setCurrentIndex } = useReplayStore()
  const { stepForward, stepBackward, seekTo } = useReplay()

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 border-t border-[var(--border-color)]">
      {/* Reset */}
      <button
        onClick={() => seekTo(0)}
        className="p-1 rounded hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
        title="Reset to start"
      >
        <Rewind size={14} />
      </button>

      {/* Step backward */}
      <button
        onClick={stepBackward}
        className="p-1 rounded hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
        title="Step backward"
      >
        <SkipBack size={14} />
      </button>

      {/* Play/Pause */}
      <button
        onClick={() => setPlaying(!playing)}
        className={`p-1.5 rounded transition-colors ${
          playing ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-tertiary)] text-[var(--text-primary)]'
        }`}
        title={playing ? 'Pause' : 'Play'}
      >
        {playing ? <Pause size={16} /> : <Play size={16} />}
      </button>

      {/* Step forward */}
      <button
        onClick={stepForward}
        className="p-1 rounded hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
        title="Step forward"
      >
        <SkipForward size={14} />
      </button>

      {/* Speed selector */}
      <div className="flex items-center gap-1 ml-2">
        {SPEEDS.map((s) => (
          <button
            key={s}
            onClick={() => setSpeed(s)}
            className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors ${
              speed === s
                ? 'bg-[var(--accent)] text-white'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]'
            }`}
          >
            {s}x
          </button>
        ))}
      </div>
    </div>
  )
}
