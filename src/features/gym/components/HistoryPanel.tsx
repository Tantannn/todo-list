import { Trash2 } from 'lucide-react'
import { useUid } from '@/features/auth'
import { deleteWorkout } from '../data/gymRepo'
import { formatDuration, formatSet } from '../session/sessionLogic'
import { useWorkouts } from '../data/useGymData'
import { ProgressSection } from './progress/ProgressSection'

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

export const HistoryPanel = () => {
  const uid = useUid()
  const workouts = useWorkouts()

  if (workouts.isPending) return <p className="text-muted">Loading…</p>
  if (workouts.isError)
    return (
      <p role="alert" className="text-danger">
        Couldn't load history: {workouts.error.message}
      </p>
    )
  if (workouts.data.length === 0) return <p className="p-6 text-center text-muted">No finished workouts yet.</p>

  return (
    <div className="space-y-3">
      <ProgressSection workouts={workouts.data} />
      <ul className="space-y-3">
        {workouts.data.map((w) => (
          <li key={w.id}>
            <article className="space-y-2 rounded-xl bg-surface p-4">
              <header className="flex items-start gap-2">
                <div className="flex-1">
                  <h2 className="font-semibold">{w.name}</h2>
                  <p className="text-sm text-muted">
                    {formatDate(w.startedAt)} · {formatDuration(w.durationSec)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => confirm(`Delete "${w.name}" from history?`) && deleteWorkout(uid, w.id)}
                  aria-label={`Delete workout ${w.name}`}
                  className="flex size-11 items-center justify-center text-muted hover:text-danger"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </header>
              <ul className="space-y-1 text-sm">
                {w.exercises.map((e) => (
                  <li key={e.id}>
                    <span className="font-medium">{e.name}</span>{' '}
                    <span className="text-muted">{e.sets.map(formatSet).join(', ')}</span>
                  </li>
                ))}
              </ul>
            </article>
          </li>
        ))}
      </ul>
    </div>
  )
}
