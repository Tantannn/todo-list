import { Dumbbell, Play } from 'lucide-react'
import { useUid } from '@/features/auth'
import { useActiveSession } from '../activeSessionStore'
import type { SessionSource } from '../sessionLogic'
import { useRoutines, useWorkouts } from '../useGymData'
import { ActiveSessionView } from './session/ActiveSessionView'

type Props = {
  readonly onStart: (source: SessionSource | null) => void
  readonly onFinished: () => void
}

export const WorkoutPanel = ({ onStart, onFinished }: Props) => {
  const uid = useUid()
  const session = useActiveSession(uid)
  const routines = useRoutines()
  const workouts = useWorkouts()

  if (session) return <ActiveSessionView session={session} history={workouts.data ?? []} onFinished={onFinished} />

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => onStart(null)}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-accent font-medium text-white"
      >
        <Dumbbell className="size-5" aria-hidden /> Start empty workout
      </button>

      <section aria-labelledby="start-routine" className="space-y-2">
        <h2 id="start-routine" className="px-1 text-xs font-semibold tracking-wide text-muted uppercase">
          Start a routine day
        </h2>
        {routines.isPending && <p className="text-muted">Loading…</p>}
        {routines.isError && (
          <p role="alert" className="text-danger">
            Couldn't load routines: {routines.error.message}
          </p>
        )}
        {routines.data?.length === 0 && (
          <p className="text-sm text-muted">No routines yet — create one in the Routines tab.</p>
        )}
        <ul className="space-y-2">
          {routines.data?.flatMap((r) =>
            r.days.map((d) => (
              <li key={`${r.id}/${d.id}`}>
                <button
                  type="button"
                  onClick={() => onStart({ routine: r, day: d })}
                  className="flex min-h-14 w-full items-center gap-3 rounded-xl bg-surface px-4 text-left"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">
                      {d.name} <span className="font-normal text-muted">· {r.name}</span>
                    </span>
                    <span className="block truncate text-sm text-muted">
                      {d.exercises.map((e) => e.name).join(', ') || 'No exercises'}
                    </span>
                  </span>
                  <Play className="size-5 text-accent" aria-hidden />
                </button>
              </li>
            )),
          )}
        </ul>
      </section>
    </div>
  )
}
