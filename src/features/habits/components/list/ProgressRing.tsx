import { useId } from 'react'
import type { DayProgress } from '../../habitStats'

const R = 9
const CIRCUMFERENCE = 2 * Math.PI * R

/** Ring that fills with done/due; hatched when nothing is due that day. */
export const ProgressRing = ({ progress }: { readonly progress: DayProgress }) => {
  const hatchId = useId()
  if (progress.due === 0) {
    return (
      <svg viewBox="0 0 24 24" className="size-6 text-line" aria-hidden>
        <defs>
          <pattern id={hatchId} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="4" stroke="currentColor" strokeWidth="2" />
          </pattern>
        </defs>
        <circle cx="12" cy="12" r={R + 1.5} fill={`url(#${hatchId})`} />
      </svg>
    )
  }
  const filled = (progress.done / progress.due) * CIRCUMFERENCE
  return (
    <svg viewBox="0 0 24 24" className="size-6 -rotate-90" aria-hidden>
      <circle cx="12" cy="12" r={R} fill="none" strokeWidth="3" className="stroke-line" />
      {progress.done > 0 && (
        <circle
          cx="12"
          cy="12"
          r={R}
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${CIRCUMFERENCE}`}
          className="stroke-accent"
        />
      )}
    </svg>
  )
}
