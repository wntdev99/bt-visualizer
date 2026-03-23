import { useCallback, useRef } from 'react'
import { useReplayStore } from '../../stores/replay-store'
import { useReplay } from '../../hooks/useReplay'

export default function Timeline() {
  const { transitions, currentIndex, timeRange } = useReplayStore()
  const { seekTo } = useReplay()
  const barRef = useRef<HTMLDivElement>(null)

  const totalRange = timeRange[1] - timeRange[0]
  const currentTs = transitions[currentIndex]?.timestamp || timeRange[0]
  const progress = totalRange > 0 ? (currentTs - timeRange[0]) / totalRange : 0

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (!barRef.current || transitions.length === 0) return
      const rect = barRef.current.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width
      const targetTs = timeRange[0] + x * totalRange

      // Find closest transition index
      let closest = 0
      let minDiff = Infinity
      for (let i = 0; i < transitions.length; i++) {
        const diff = Math.abs(transitions[i].timestamp - targetTs)
        if (diff < minDiff) {
          minDiff = diff
          closest = i
        }
      }
      seekTo(closest)
    },
    [transitions, timeRange, totalRange, seekTo],
  )

  const formatTime = (us: number) => {
    const sec = us / 1_000_000
    return sec.toFixed(2) + 's'
  }

  return (
    <div className="px-3 py-2">
      <div className="flex items-center justify-between text-[10px] text-[var(--text-secondary)] mb-1">
        <span>{formatTime(timeRange[0])}</span>
        <span className="font-mono text-[var(--accent)]">
          {formatTime(currentTs)} ({currentIndex + 1}/{transitions.length})
        </span>
        <span>{formatTime(timeRange[1])}</span>
      </div>

      <div
        ref={barRef}
        onClick={handleClick}
        className="relative h-6 bg-[var(--bg-primary)] rounded cursor-pointer overflow-hidden border border-[var(--border-color)]"
      >
        {/* Progress bar */}
        <div
          className="absolute top-0 left-0 h-full bg-[var(--accent)]/30 transition-all duration-75"
          style={{ width: `${progress * 100}%` }}
        />

        {/* Transition markers */}
        {transitions.map((t, i) => {
          const x = totalRange > 0 ? (t.timestamp - timeRange[0]) / totalRange : 0
          const color = t.newStatus === 'SUCCESS' ? '#10b981'
            : t.newStatus === 'FAILURE' ? '#ef4444'
            : t.newStatus === 'RUNNING' ? '#f59e0b'
            : '#6b7280'
          return (
            <div
              key={i}
              className="absolute top-0 w-px h-full opacity-50"
              style={{ left: `${x * 100}%`, backgroundColor: color }}
            />
          )
        })}

        {/* Playhead */}
        <div
          className="absolute top-0 w-0.5 h-full bg-white"
          style={{ left: `${progress * 100}%` }}
        />
      </div>
    </div>
  )
}
