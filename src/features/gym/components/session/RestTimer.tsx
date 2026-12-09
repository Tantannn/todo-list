import { Timer, X } from 'lucide-react'
import { useEffect } from 'react'
import { formatDuration } from '../../sessionLogic'
import { useTick } from '../../useTick'

const REST_PRESETS_SEC = [60, 90, 120] as const

type Props = {
  readonly endsAt: number
  readonly onRestart: (seconds: number) => void
  readonly onDismiss: () => void
}

/** Stores an end timestamp, not a counter, so it stays correct after the app is backgrounded. */
export const RestTimer = ({ endsAt, onRestart, onDismiss }: Props) => {
  const now = useTick()
  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000))
  const done = remaining === 0

  useEffect(() => {
    if (done) navigator.vibrate?.(300)
  }, [done])

  return (
    <div
      role="timer"
      aria-live="polite"
      className="pb-safe sticky bottom-0 flex items-center gap-2 border-t border-line bg-surface px-3 py-2"
    >
      <Timer className={`size-5 ${done ? 'text-accent' : 'text-muted'}`} aria-hidden />
      <span className="w-16 font-mono text-lg tabular-nums">
        {done ? 'Go!' : formatDuration(remaining)}
      </span>
      <div className="flex flex-1 justify-end gap-1">
        {REST_PRESETS_SEC.map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => onRestart(sec)}
            className="h-11 rounded-lg bg-surface-2 px-3 text-sm"
          >
            {sec}s
          </button>
        ))}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Hide rest timer"
          className="flex size-11 items-center justify-center text-muted"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  )
}
