import { ArrowLeft, Plus } from 'lucide-react'
import { useState } from 'react'
import { useUid } from '@/features/auth'
import { updateRoutine } from '../../data/gymRepo'
import { moveItem, newRoutineExercise, patchDay, reorderById, replaceRoutineExercise } from '../../routines/routineLogic'
import type { Routine, RoutineDay, RoutineExercise } from '../../types'
import { useDebouncedDraft } from '../../session/useDebouncedDraft'
import { SortableList } from '../exercise-card/SortableList'
import { ExercisePicker } from '../picker/ExercisePicker'
import { DayExerciseCard } from './DayExerciseCard'

type Props = {
  readonly routine: Routine
  readonly day: RoutineDay
  readonly onClose: () => void
}

type Picking = { readonly kind: 'add' } | { readonly kind: 'replace'; readonly exercise: RoutineExercise }

// Parent renders with key={day.id} so the uncontrolled name input and the draft reset per day.
export const DayEditor = ({ routine, day, onClose }: Props) => {
  const uid = useUid()
  const typing = useDebouncedDraft<RoutineExercise[]>()
  const [picking, setPicking] = useState<Picking | null>(null)

  const exercises = typing.draft ?? day.exercises
  const save = (patch: Partial<Omit<RoutineDay, 'id'>>) =>
    updateRoutine(uid, routine.id, {
      days: patchDay(routine.days, day.id, patch),
    })
  /** Structural changes (add/remove/reorder/replace) save now, folding in any pending keystrokes. */
  const saveExercises = (next: RoutineExercise[]) => {
    typing.cancel()
    save({ exercises: next })
  }
  /** Set/rest edits are debounced; flushed when focus leaves the editor, the app hides, or on unmount. */
  const editExercise = (next: RoutineExercise) =>
    typing.set(
      exercises.map((e) => (e.id === next.id ? next : e)),
      (value) => save({ exercises: value }),
    )

  return (
    <div
      className="space-y-3 pb-4"
      onBlur={(e) => {
        // Moving between inputs inside the editor isn't "leaving": keep batching.
        if (!e.currentTarget.contains(e.relatedTarget)) typing.flush()
      }}
    >
      <header className="flex items-center gap-1">
        <button
          type="button"
          onClick={onClose}
          aria-label={`Back to ${routine.name}`}
          className="flex size-11 items-center justify-center text-muted"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </button>
        <input
          defaultValue={day.name}
          aria-label="Day name"
          onBlur={(e) => {
            const name = e.target.value.trim()
            if (!name || name === day.name) return
            typing.cancel()
            save({ name, exercises })
          }}
          className="min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none"
        />
      </header>

      {exercises.length === 0 && <p className="p-4 text-center text-muted">No exercises in this day yet.</p>}
      <SortableList
        items={exercises}
        label={`${day.name} exercises`}
        onReorder={(activeId, overId) => saveExercises(reorderById(exercises, activeId, overId))}
        renderItem={(ex, i, handle) => (
          <DayExerciseCard
            exercise={ex}
            handle={handle}
            onChange={editExercise}
            actions={{
              isFirst: i === 0,
              isLast: i === exercises.length - 1,
              onReplace: () => setPicking({ kind: 'replace', exercise: ex }),
              onMove: (delta) => saveExercises(moveItem(exercises, i, delta)),
              onRemove: () => saveExercises(exercises.filter((e) => e.id !== ex.id)),
            }}
          />
        )}
      />

      <button
        type="button"
        onClick={() => setPicking({ kind: 'add' })}
        className="flex h-12 w-full items-center justify-center gap-1 rounded-xl bg-surface-2 text-accent"
      >
        <Plus className="size-4" aria-hidden /> Add exercises
      </button>

      {picking?.kind === 'add' && (
        <ExercisePicker
          mode="add"
          onClose={() => setPicking(null)}
          onAdd={(picks) => {
            saveExercises([...exercises, ...picks.map((p) => newRoutineExercise(p))])
            setPicking(null)
          }}
        />
      )}
      {picking?.kind === 'replace' && (
        <ExercisePicker
          mode="replace"
          replacing={picking.exercise.name}
          onClose={() => setPicking(null)}
          onReplace={(pick) => {
            const id = picking.exercise.id
            saveExercises(exercises.map((e) => (e.id === id ? replaceRoutineExercise(e, pick) : e)))
            setPicking(null)
          }}
        />
      )}
    </div>
  )
}
