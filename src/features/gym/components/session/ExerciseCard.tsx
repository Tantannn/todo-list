import { Plus, Trash2 } from 'lucide-react'
import { formatSet } from '../../sessionLogic'
import type { WorkoutExercise, WorkoutSet } from '../../types'
import { SetRow } from './SetRow'

type Props = {
  readonly exercise: WorkoutExercise
  readonly lastSets: readonly WorkoutSet[] | null
  readonly onSetChange: (setId: string, patch: Partial<Omit<WorkoutSet, 'id'>>) => void
  readonly onAddSet: () => void
  readonly onRemoveSet: (setId: string) => void
  readonly onRemove: () => void
}

export const ExerciseCard = ({ exercise, lastSets, onSetChange, onAddSet, onRemoveSet, onRemove }: Props) => (
  <section aria-label={exercise.name} className="space-y-2 rounded-xl bg-surface p-3">
    <header className="flex items-center gap-2">
      <h2 className="flex-1 truncate font-semibold">{exercise.name}</h2>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${exercise.name}`}
        className="flex size-11 items-center justify-center text-muted hover:text-danger"
      >
        <Trash2 className="size-4" aria-hidden />
      </button>
    </header>
    {lastSets && (
      <p className="text-xs text-muted">Last time: {lastSets.map(formatSet).join(', ')}</p>
    )}
    <ul className="space-y-2">
      {exercise.sets.map((set, i) => (
        <SetRow
          key={set.id}
          index={i}
          set={set}
          onChange={(patch) => onSetChange(set.id, patch)}
          onRemove={() => onRemoveSet(set.id)}
        />
      ))}
    </ul>
    <button
      type="button"
      onClick={onAddSet}
      className="flex h-11 w-full items-center justify-center gap-1 rounded-lg text-sm text-accent hover:bg-surface-2"
    >
      <Plus className="size-4" aria-hidden /> Add set
    </button>
  </section>
)
