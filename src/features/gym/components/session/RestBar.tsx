import { SkipForward, Timer } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect } from 'react'
import { formatDuration, restRemainingSec, type Rest } from '../../session/sessionLogic'
import { REST_STEP_SEC } from '../../types'
import { useTick } from '@/core/useTick'

type Props = {
  readonly rest: Rest
  readonly onAdjust: (deltaSec: number) => void
  readonly onSkip: () => void
}

const BTN = 'h-11 rounded-lg bg-surface-2 px-3 text-sm tabular-nums'

/** Sticky top bar. Deadline-based, so it stays correct after the app is backgrounded. */
export const RestBar = ({ rest, onAdjust, onSkip }: Props) => {
  const now = useTick()
  const remaining = restRemainingSec(rest, now)
  const done = remaining === 0

  useEffect(() => {
    if (done) navigator.vibrate?.(300)
  }, [done])

  return (
    <motion.div
      initial={{ y: '-100%', opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '-100%', opacity: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 34 }}
      className="sticky top-0 z-10 -mx-2 flex items-center gap-2 border-b border-line bg-surface px-3 py-2 lg:-mx-4"
    >
      <Timer className={`size-5 shrink-0 ${done ? 'text-accent' : 'text-muted'}`} aria-hidden />
      <div role="timer" aria-live="polite" className="min-w-0 flex-1">
        <span className="block font-mono text-lg leading-tight tabular-nums">
          {done ? 'Rest over' : formatDuration(remaining)}
        </span>
        <span className="block truncate text-xs text-muted">{rest.exerciseName}</span>
      </div>
      <button type="button" onClick={() => onAdjust(-REST_STEP_SEC)} aria-label={`Rest ${REST_STEP_SEC} seconds less`} className={BTN}>
        −{REST_STEP_SEC}
      </button>
      <button type="button" onClick={() => onAdjust(REST_STEP_SEC)} aria-label={`Rest ${REST_STEP_SEC} seconds more`} className={BTN}>
        +{REST_STEP_SEC}
      </button>
      <button
        type="button"
        onClick={onSkip}
        className="flex h-11 items-center gap-1 rounded-lg bg-accent px-3 text-sm font-medium text-white"
      >
        <SkipForward className="size-4" aria-hidden /> {done ? 'Close' : 'Skip'}
      </button>
    </motion.div>
  )
}
