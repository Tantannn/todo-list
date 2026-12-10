import { Check, X } from 'lucide-react'
import { motion } from 'motion/react'
import type { Track } from '../../progress/trackLogic'
import type { WorkoutSet } from '../../types'
import type { WeightEntry, WeightUnit } from '../../weight/weightLogic'
import { SetFields } from '../exercise-card/SetFields'
import { ROW_MOTION, ROW_REMOVE, SET_BADGE } from '../exercise-card/styles'
import { SwipeToDelete } from '../exercise-card/SwipeToDelete'

type Props = {
  readonly index: number
  readonly set: WorkoutSet
  readonly previous: string | null
  readonly entry: WeightEntry
  readonly track: Track
  readonly unit: WeightUnit
  readonly onChange: (patch: Partial<Omit<WorkoutSet, 'id'>>) => void
  readonly onRemove: () => void
}

/** Shared with ExerciseCard's header row so columns line up. */
export const SET_GRID =
  'grid grid-cols-[2rem_minmax(0,1fr)_4rem_4rem_2.25rem_1.75rem] items-center gap-1.5 sm:grid-cols-[2rem_minmax(0,1fr)_5rem_5rem_2.25rem_1.75rem] sm:gap-2'

export const SetRow = ({ index, set, previous, entry, track, unit, onChange, onRemove }: Props) => (
  <motion.li {...ROW_MOTION} className="group">
    <SwipeToDelete onDelete={onRemove}>
      <div className={`${SET_GRID} py-0.5 transition-colors duration-300 ${set.isDone ? 'bg-accent/10' : ''}`}>
        <span className={SET_BADGE}>{index + 1}</span>
        <span className="truncate text-center text-xs text-muted tabular-nums" aria-label={`Set ${index + 1} previous`}>
          {previous ?? '—'}
        </span>
        <SetFields
          track={track}
          entry={entry}
          unit={unit}
          values={set}
          label={`Set ${index + 1}`}
          onChange={onChange}
        />
        <button
          type="button"
          role="checkbox"
          aria-checked={set.isDone}
          aria-label={`Set ${index + 1} done`}
          onClick={() => onChange({ isDone: !set.isDone })}
          className={`flex size-9 items-center justify-center rounded-md border-2 transition-colors ${set.isDone ? 'border-accent bg-accent text-white' : 'border-line text-transparent'}`}
        >
          <motion.span
            key={String(set.isDone)}
            initial={set.isDone ? { scale: 0.4 } : false}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 20 }}
            className="flex"
          >
            <Check className="size-4" strokeWidth={3} aria-hidden />
          </motion.span>
        </button>
        <button type="button" onClick={onRemove} aria-label={`Remove set ${index + 1}`} className={ROW_REMOVE}>
          <X className="size-4" aria-hidden />
        </button>
      </div>
    </SwipeToDelete>
  </motion.li>
)
