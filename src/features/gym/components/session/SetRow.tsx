import { Check, X } from 'lucide-react'
import { MAX_REPS, MAX_WEIGHT_KG, type WorkoutSet } from '../../types'

type Props = {
  readonly index: number
  readonly set: WorkoutSet
  readonly onChange: (patch: Partial<Omit<WorkoutSet, 'id'>>) => void
  readonly onRemove: () => void
}

const parseNum = (value: string, max: number, integer: boolean): number | null => {
  if (value === '') return null
  const n = Number(value)
  if (!Number.isFinite(n)) return null
  const clamped = Math.min(max, Math.max(0, n))
  return integer ? Math.round(clamped) : clamped
}

const NUM = 'h-11 w-full rounded-lg bg-surface-2 text-center tabular-nums outline-none focus:ring-2 focus:ring-accent'

export const SetRow = ({ index, set, onChange, onRemove }: Props) => (
  <li className={`grid grid-cols-[2rem_1fr_1fr_2.75rem_2.75rem] items-center gap-2 ${set.isDone ? 'opacity-70' : ''}`}>
    <span className="text-center text-sm text-muted">{index + 1}</span>
    <input
      type="number"
      inputMode="decimal"
      min={0}
      max={MAX_WEIGHT_KG}
      step="any"
      value={set.weightKg ?? ''}
      onChange={(e) => onChange({ weightKg: parseNum(e.target.value, MAX_WEIGHT_KG, false) })}
      aria-label={`Set ${index + 1} weight in kg`}
      placeholder="kg"
      className={NUM}
    />
    <input
      type="number"
      inputMode="numeric"
      min={0}
      max={MAX_REPS}
      value={set.reps ?? ''}
      onChange={(e) => onChange({ reps: parseNum(e.target.value, MAX_REPS, true) })}
      aria-label={`Set ${index + 1} reps`}
      placeholder="reps"
      className={NUM}
    />
    <button
      type="button"
      role="checkbox"
      aria-checked={set.isDone}
      aria-label={`Set ${index + 1} done`}
      onClick={() => onChange({ isDone: !set.isDone })}
      className={`flex size-11 items-center justify-center rounded-lg border-2 ${set.isDone ? 'border-accent bg-accent text-white' : 'border-line text-transparent'}`}
    >
      <Check className="size-5" strokeWidth={3} aria-hidden />
    </button>
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Remove set ${index + 1}`}
      className="flex size-11 items-center justify-center text-muted hover:text-danger"
    >
      <X className="size-4" aria-hidden />
    </button>
  </li>
)
