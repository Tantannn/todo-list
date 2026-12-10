import { Plus } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import { useState } from 'react'
import { useUid } from '@/features/auth'
import { setActiveSession } from '../../session/activeSessionStore'
import { saveWorkout } from '../../data/gymRepo'
import {
  addExercises,
  addSet,
  adjustRest,
  countUndoneSets,
  finishSession,
  formatDuration,
  lastPerformance,
  removeExercise,
  removeSet,
  reorderSessionExercises,
  replaceSessionExercise,
  setRestSec,
  startRest,
  updateSet,
  type Rest,
} from '../../session/sessionLogic'
import type { ActiveSession, Workout, WorkoutExercise, WorkoutSet } from '../../types'
import { moveItem } from '../../routines/routineLogic'
import { useRoutines } from '../../data/useGymData'
import { useTick } from '@/core/useTick'
import { SortableList } from '../exercise-card/SortableList'
import { ExercisePicker } from '../picker/ExercisePicker'
import { ExerciseCard } from './ExerciseCard'
import { routineSaveOffer } from './offerRoutineSave'
import { RestBar } from './RestBar'

type Picking = { readonly kind: 'add' } | { readonly kind: 'replace'; readonly exercise: WorkoutExercise }

type Props = {
  readonly session: ActiveSession
  readonly history: readonly Workout[]
  readonly onFinished: () => void
}

export const ActiveSessionView = ({ session, history, onFinished }: Props) => {
  const uid = useUid()
  const now = useTick()
  const routines = useRoutines()
  const [rest, setRest] = useState<Rest | null>(null)
  const [picking, setPicking] = useState<Picking | null>(null)

  const elapsedSec = Math.max(0, Math.floor((now - new Date(session.startedAt).getTime()) / 1000))
  const update = (next: ActiveSession) => setActiveSession(uid, next)

  const changeSet = (ex: WorkoutExercise, setId: string, patch: Partial<Omit<WorkoutSet, 'id'>>) => {
    update(updateSet(session, ex.id, setId, patch))
    if (patch.isDone && ex.restSec > 0) setRest(startRest(ex.name, ex.restSec))
  }

  // Finish asks at most one question. The routine offer wins; its answer never cancels the finish.
  const finish = () => {
    const workout = finishSession(session)
    const offer = routineSaveOffer(uid, session, routines.data ?? [])
    if (offer) {
      if (confirm(offer.question)) offer.apply()
    } else if (workout.exercises.length === 0) {
      if (!confirm('No sets are ticked, so nothing goes to history. Discard this workout?')) return
    } else {
      const undone = countUndoneSets(session)
      if (undone > 0 && !confirm(`${undone} set${undone === 1 ? ' is' : 's are'} not ticked and won't be saved. Finish anyway?`))
        return
    }
    setActiveSession(uid, null)
    if (workout.exercises.length === 0) return
    saveWorkout(uid, workout)
    onFinished()
  }

  const discard = () => {
    if (confirm('Discard this workout? Nothing will be saved.')) setActiveSession(uid, null)
  }

  return (
    <div className="flex min-h-full flex-col">
      <AnimatePresence>
        {rest && (
          <RestBar rest={rest} onAdjust={(delta) => setRest(adjustRest(rest, delta))} onSkip={() => setRest(null)} />
        )}
      </AnimatePresence>
      <header className="flex items-center gap-2 py-2">
        <input
          value={session.name}
          onChange={(e) => update({ ...session, name: e.target.value })}
          aria-label="Workout name"
          className="min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none"
        />
        <span className="font-mono text-muted tabular-nums" aria-label="Elapsed time">
          {formatDuration(elapsedSec)}
        </span>
        <button type="button" onClick={finish} className="h-11 rounded-lg bg-accent px-4 font-medium text-white">
          Finish
        </button>
      </header>

      <div className="flex-1 space-y-3 pb-4">
        {session.exercises.length === 0 && <p className="p-4 text-center text-muted">Add an exercise to begin.</p>}
        <SortableList
          items={session.exercises}
          label="Workout exercises"
          onReorder={(activeId, overId) => update(reorderSessionExercises(session, activeId, overId))}
          renderItem={(ex, i, handle) => (
            <ExerciseCard
              exercise={ex}
              lastSets={lastPerformance(history, ex)}
              handle={handle}
              actions={{
                isFirst: i === 0,
                isLast: i === session.exercises.length - 1,
                onReplace: () => setPicking({ kind: 'replace', exercise: ex }),
                onMove: (delta) => update({ ...session, exercises: moveItem(session.exercises, i, delta) }),
                onRemove: () => update(removeExercise(session, ex.id)),
              }}
              onSetChange={(setId, patch) => changeSet(ex, setId, patch)}
              onRestChange={(sec) => update(setRestSec(session, ex.id, sec))}
              onAddSet={() => update(addSet(session, ex.id))}
              onRemoveSet={(setId) => update(removeSet(session, ex.id, setId))}
            />
          )}
        />

        <button
          type="button"
          onClick={() => setPicking({ kind: 'add' })}
          className="flex h-12 w-full items-center justify-center gap-1 rounded-xl bg-surface-2 text-accent"
        >
          <Plus className="size-4" aria-hidden /> Add exercise
        </button>

        <button type="button" onClick={discard} className="h-11 w-full rounded-lg border border-line text-danger">
          Discard workout
        </button>
      </div>

      {picking?.kind === 'add' && (
        <ExercisePicker
          mode="add"
          onClose={() => setPicking(null)}
          onAdd={(picks) => {
            update(addExercises(session, picks))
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
            update(replaceSessionExercise(session, picking.exercise.id, pick))
            setPicking(null)
          }}
        />
      )}
    </div>
  )
}
