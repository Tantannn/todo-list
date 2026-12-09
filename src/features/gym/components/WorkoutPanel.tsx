import { Dumbbell, Play } from 'lucide-react'
import { useUid } from '@/features/auth'
import { setActiveSession, useActiveSession } from '../activeSessionStore'
import { startSession } from '../sessionLogic'
import type { WorkoutTemplate } from '../types'
import { useTemplates, useWorkouts } from '../useGymData'
import { ActiveSessionView } from './session/ActiveSessionView'

export const WorkoutPanel = ({ onFinished }: { readonly onFinished: () => void }) => {
  const uid = useUid()
  const session = useActiveSession(uid)
  const templates = useTemplates()
  const workouts = useWorkouts()

  if (session)
    return <ActiveSessionView session={session} history={workouts.data ?? []} onFinished={onFinished} />

  const start = (template: WorkoutTemplate | null) => setActiveSession(uid, startSession(template))

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => start(null)}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-accent font-medium text-white"
      >
        <Dumbbell className="size-5" aria-hidden /> Start empty workout
      </button>

      <section aria-label="Start from template" className="space-y-2">
        <h2 className="px-1 text-xs font-semibold tracking-wide text-muted uppercase">From template</h2>
        {templates.isPending && <p className="text-muted">Loading…</p>}
        {templates.isError && (
          <p role="alert" className="text-danger">
            Couldn't load templates: {templates.error.message}
          </p>
        )}
        {templates.data?.length === 0 && (
          <p className="text-sm text-muted">No templates yet — create one in the Templates tab.</p>
        )}
        <ul className="space-y-2">
          {templates.data?.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => start(t)}
                className="flex min-h-14 w-full items-center gap-3 rounded-xl bg-surface px-4 text-left"
              >
                <span className="flex-1">
                  <span className="block font-medium">{t.name}</span>
                  <span className="block truncate text-sm text-muted">
                    {t.exercises.map((e) => e.name).join(', ') || 'No exercises'}
                  </span>
                </span>
                <Play className="size-5 text-accent" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
