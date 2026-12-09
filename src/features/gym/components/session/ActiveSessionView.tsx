import { Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useUid } from '@/features/auth'
import { setActiveSession } from '../../activeSessionStore'
import { saveWorkout } from '../../gymRepo'
import {
  addExercise,
  addSet,
  finishSession,
  formatDuration,
  lastPerformance,
  removeExercise,
  removeSet,
  restDeadline,
  updateSet,
} from '../../sessionLogic'
import type { ActiveSession, Workout, WorkoutSet } from '../../types'
import { useTick } from '../../useTick'
import { ExerciseCard } from './ExerciseCard'
import { RestTimer } from './RestTimer'

type Props = {
  readonly session: ActiveSession
  readonly history: readonly Workout[]
  readonly onFinished: () => void
}

const DEFAULT_REST_SEC = 90

export const ActiveSessionView = ({ session, history, onFinished }: Props) => {
  const uid = useUid()
  const now = useTick()
  const [restSec, setRestSec] = useState(DEFAULT_REST_SEC)
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null)
  const [newExercise, setNewExercise] = useState('')

  const elapsedSec = Math.max(0, Math.floor((now - new Date(session.startedAt).getTime()) / 1000))
  const update = (next: ActiveSession) => setActiveSession(uid, next)

  const startRest = (seconds: number) => {
    setRestSec(seconds)
    setRestEndsAt(restDeadline(seconds))
  }

  const changeSet = (exerciseId: string, setId: string, patch: Partial<Omit<WorkoutSet, 'id'>>) => {
    update(updateSet(session, exerciseId, setId, patch))
    if (patch.isDone) startRest(restSec)
  }

  const submitExercise = (e: FormEvent) => {
    e.preventDefault()
    const name = newExercise.trim()
    if (!name) return
    update(addExercise(session, name))
    setNewExercise('')
  }

  const finish = () => {
    const workout = finishSession(session)
    if (workout.exercises.length === 0) {
      if (!confirm('No sets are checked as done. Discard this workout?')) return
      setActiveSession(uid, null)
      return
    }
    saveWorkout(uid, workout)
    setActiveSession(uid, null)
    onFinished()
  }

  const discard = () => {
    if (confirm('Discard this workout? Nothing will be saved.')) setActiveSession(uid, null)
  }

  return (
    <div className="flex min-h-full flex-col">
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
      </header>

      <div className="flex-1 space-y-3 pb-4">
        {session.exercises.map((ex) => (
          <ExerciseCard
            key={ex.id}
            exercise={ex}
            lastSets={lastPerformance(history, ex.name)}
            onSetChange={(setId, patch) => changeSet(ex.id, setId, patch)}
            onAddSet={() => update(addSet(session, ex.id))}
            onRemoveSet={(setId) => update(removeSet(session, ex.id, setId))}
            onRemove={() => update(removeExercise(session, ex.id))}
          />
        ))}

        <form onSubmit={submitExercise} className="flex items-center gap-2 rounded-xl bg-surface-2 px-3">
          <Plus className="size-5 text-muted" aria-hidden />
          <input
            value={newExercise}
            onChange={(e) => setNewExercise(e.target.value)}
            placeholder="Add exercise"
            aria-label="New exercise name"
            enterKeyHint="done"
            className="h-12 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
          />
        </form>

        <div className="flex gap-2 pt-2">
          <button type="button" onClick={discard} className="h-11 flex-1 rounded-lg border border-line text-danger">
            Discard
          </button>
          <button type="button" onClick={finish} className="h-11 flex-[2] rounded-lg bg-accent font-medium text-white">
            Finish Workout
          </button>
        </div>
      </div>

      {restEndsAt !== null && (
        <RestTimer endsAt={restEndsAt} onRestart={startRest} onDismiss={() => setRestEndsAt(null)} />
      )}
    </div>
  )
}
