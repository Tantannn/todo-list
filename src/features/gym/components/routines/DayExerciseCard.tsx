import { Plus, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { addRoutineSet, patchRoutineSet, removeRoutineSet } from '../../routines/routineLogic'
import { trackFor, trackHeaders } from '../../progress/trackLogic'
import { MAX_SETS, type RoutineExercise } from '../../types'
import { entryFor } from '../../weight/weightLogic'
import { togglePerSide, useWeightPrefs } from '../../weight/weightPrefs'
import { SetFields } from '../exercise-card/SetFields'
import { ExerciseHeader } from '../exercise-card/ExerciseHeader'
import type { ExerciseMenuActions } from '../exercise-card/ExerciseMenu'
import type { DragHandle } from '../exercise-card/SortableList'
import { ADD_SET_BTN, CARD, ROW_MOTION, ROW_REMOVE, SET_BADGE, TABLE_HEAD } from '../exercise-card/styles'
import { SwipeToDelete } from '../exercise-card/SwipeToDelete'

type Props = {
  readonly exercise: RoutineExercise
  readonly handle: DragHandle
  readonly actions: ExerciseMenuActions
  readonly onChange: (next: RoutineExercise) => void
}

const GRID =
  'grid grid-cols-[2rem_4.5rem_4.5rem_minmax(0,1fr)_1.75rem] items-center gap-2 sm:grid-cols-[2rem_5rem_5rem_minmax(0,1fr)_1.75rem]'

export const DayExerciseCard = ({ exercise: ex, handle, actions, onChange }: Props) => {
  const prefs = useWeightPrefs()
  const entry = entryFor(ex.exerciseId, prefs)
  const track = trackFor(ex.exerciseId)
  const [colA, colB] = trackHeaders(track, entry, prefs.unit)
  return (
  <section aria-label={ex.name} className={CARD}>
    <ExerciseHeader
      name={ex.name}
      restSec={ex.restSec}
      onRestChange={(restSec) => onChange({ ...ex, restSec })}
      handle={handle}
      actions={actions}
      perSide={
        track === 'weightReps'
          ? { on: entry === 'perSide', onToggle: () => togglePerSide(ex.exerciseId, entry === 'perSide') }
          : undefined
      }
    />
    <div className={`${GRID} ${TABLE_HEAD}`} aria-hidden>
      <span>Set</span>
      <span>{colA}</span>
      <span>{colB}</span>
      <span />
      <span />
    </div>
    <ol>
      {/* Routine sets have no ids, so rows are keyed by position. */}
      <AnimatePresence initial={false}>
        {ex.sets.map((s, i) => (
          <motion.li key={i} {...ROW_MOTION} className="group">
            <SwipeToDelete onDelete={() => onChange(removeRoutineSet(ex, i))}>
              <div className={`${GRID} py-0.5`}>
                <span className={SET_BADGE}>{i + 1}</span>
                <SetFields
                  track={track}
                  entry={entry}
                  unit={prefs.unit}
                  values={{ weightKg: s.kg, reps: s.reps, durationSec: s.durationSec, distanceM: s.distanceM }}
                  label={`${ex.name} set ${i + 1} target`}
                  onChange={({ weightKg, ...rest }) =>
                    onChange(patchRoutineSet(ex, i, weightKg === undefined ? rest : { ...rest, kg: weightKg }))
                  }
                />
                <span />
                <button
                  type="button"
                  onClick={() => onChange(removeRoutineSet(ex, i))}
                  aria-label={`Remove set ${i + 1}`}
                  className={ROW_REMOVE}
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
            </SwipeToDelete>
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
    <button
      type="button"
      disabled={ex.sets.length >= MAX_SETS}
      onClick={() => onChange(addRoutineSet(ex))}
      className={ADD_SET_BTN}
    >
      <Plus className="size-4" aria-hidden /> Add set
    </button>
  </section>
  )
}
