import { ChevronRight, Dumbbell } from 'lucide-react'
import { useUid } from '@/features/auth'
import { useActiveSession } from '../session/activeSessionStore'
import { formatDuration, type SessionSource } from '../session/sessionLogic'
import type { ActiveSession, GymLocation } from '../types'
import { useRoutines } from '../data/useGymData'
import { useTick } from '@/core/useTick'
import { RoutineList } from './routines/RoutineList'

type Props = {
  /** Day open in the right panel (highlighted in the list). */
  readonly location: GymLocation
  readonly addingRoutine: boolean
  readonly onCloseAddRoutine: () => void
  /** Opens a day in the right panel; no location = back to the running workout. */
  readonly onOpen: (location?: GymLocation) => void
  readonly onStart: (source: SessionSource | null) => void
}

/** Left column: start/resume + routines. Days and the running workout open in GymPanel. */
export const WorkoutPanel = ({ location, addingRoutine, onCloseAddRoutine, onOpen, onStart }: Props) => {
  const uid = useUid()
  const session = useActiveSession(uid)
  const routines = useRoutines()

  return (
    <div className="space-y-4">
      {session ? (
        <ResumeBanner session={session} onResume={() => onOpen()} />
      ) : (
        // Same shape as the task QuickAdd row, so both pages start the same way.
        <button
          type="button"
          onClick={() => onStart(null)}
          className="flex h-10 w-full items-center gap-2 rounded-lg bg-surface-2 px-3 text-left text-sm text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Dumbbell className="size-4 text-accent" aria-hidden />
          <span className="flex-1">Start empty workout</span>
        </button>
      )}

      {routines.isPending && <p className="px-2 text-sm text-muted">Loading…</p>}
      {routines.isError && (
        <p role="alert" className="px-2 text-sm text-danger">
          Couldn't load routines: {routines.error.message}
        </p>
      )}
      {routines.data && (
        <RoutineList
          routines={routines.data}
          selected={location}
          adding={addingRoutine}
          onCloseAdd={onCloseAddRoutine}
          onOpenDay={(routineId, dayId) => onOpen({ routineId, dayId })}
          onStart={onStart}
        />
      )}
    </div>
  )
}

type BannerProps = { readonly session: ActiveSession; readonly onResume: () => void }

/** Accent-tinted strip with a live timer: the one thing on the page that's "in progress". */
const ResumeBanner = ({ session, onResume }: BannerProps) => {
  const now = useTick()
  const elapsedSec = Math.max(0, Math.floor((now - new Date(session.startedAt).getTime()) / 1000))
  return (
    <button
      type="button"
      onClick={onResume}
      className="flex min-h-12 w-full items-center gap-3 rounded-lg bg-accent/10 px-3 text-left hover:bg-accent/15 focus-visible:outline-2 focus-visible:outline-accent"
    >
      <span className="relative flex size-2.5 shrink-0" aria-hidden>
        <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-60 motion-reduce:animate-none" />
        <span className="relative size-2.5 rounded-full bg-accent" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-medium text-accent">Workout in progress</span>
        <span className="block truncate text-sm font-medium">{session.name}</span>
      </span>
      <span className="font-mono text-sm text-muted tabular-nums" aria-label="Elapsed time">
        {formatDuration(elapsedSec)}
      </span>
      <ChevronRight className="size-4 text-muted" aria-hidden />
    </button>
  )
}
