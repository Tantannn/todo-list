import { Plus } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import { previousLabel } from '../../session/sessionLogic'
import type { WorkoutExercise, WorkoutSet } from '../../types'
import { formatSetSummary, trackFor, trackHeaders } from '../../progress/trackLogic'
import { entryFor } from '../../weight/weightLogic'
import { togglePerSide, useWeightPrefs } from '../../weight/weightPrefs'
import { ExerciseHeader } from '../exercise-card/ExerciseHeader'
import type { ExerciseMenuActions } from '../exercise-card/ExerciseMenu'
import type { DragHandle } from '../exercise-card/SortableList'
import { ADD_SET_BTN, CARD, TABLE_HEAD } from '../exercise-card/styles'
import { SET_GRID, SetRow } from './SetRow'

type Props = {
  readonly exercise: WorkoutExercise
  readonly lastSets: readonly WorkoutSet[] | null
  readonly handle: DragHandle
  readonly actions: ExerciseMenuActions
  readonly onSetChange: (setId: string, patch: Partial<Omit<WorkoutSet, 'id'>>) => void
  readonly onRestChange: (seconds: number) => void
  readonly onAddSet: () => void
  readonly onRemoveSet: (setId: string) => void
}

export const ExerciseCard = ({
  exercise,
  lastSets,
  handle,
  actions,
  onSetChange,
  onRestChange,
  onAddSet,
  onRemoveSet,
}: Props) => {
  const prefs = useWeightPrefs()
  const entry = entryFor(exercise.exerciseId, prefs)
  const id = exercise.exerciseId
  const track = trackFor(id)
  const [colA, colB] = trackHeaders(track, entry, prefs.unit)
  return (
  <section aria-label={exercise.name} className={CARD}>
    <ExerciseHeader
      name={exercise.name}
      restSec={exercise.restSec}
      onRestChange={onRestChange}
      handle={handle}
      actions={actions}
      perSide={id && track === 'weightReps' ? { on: entry === 'perSide', onToggle: () => togglePerSide(id, entry === 'perSide') } : undefined}
    />
    <div className={`${SET_GRID} ${TABLE_HEAD}`} aria-hidden>
      <span>Set</span>
      <span>Previous</span>
      <span>{colA}</span>
      <span>{colB}</span>
      <span>✓</span>
      <span />
    </div>
    <ul>
      <AnimatePresence initial={false}>
        {exercise.sets.map((set, i) => (
          <SetRow
            key={set.id}
            index={i}
            set={set}
            previous={previousLabel(lastSets, i, (s) => formatSetSummary(s, track, prefs.unit))}
            entry={entry}
            track={track}
            unit={prefs.unit}
            onChange={(patch) => onSetChange(set.id, patch)}
            onRemove={() => onRemoveSet(set.id)}
          />
        ))}
      </AnimatePresence>
    </ul>
    <button type="button" onClick={onAddSet} className={ADD_SET_BTN}>
      <Plus className="size-4" aria-hidden /> Add set
    </button>
  </section>
  )
}
