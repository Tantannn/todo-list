import { useUid } from '@/features/auth'
import { useActiveSession } from '../session/activeSessionStore'
import type { GymLocation } from '../types'
import { useRoutines, useWorkouts } from '../data/useGymData'
import { DayEditor } from './routines/DayEditor'
import { ActiveSessionView } from './session/ActiveSessionView'

type Props = {
  readonly location: GymLocation
  /** Clears the location (closes the day editor). */
  readonly onCloseDay: () => void
  readonly onFinished: () => void
}

// Same shell as the task detail: full screen on phones, right column on lg.
const ASIDE =
  'pt-safe pb-safe fixed inset-0 z-20 overflow-y-auto bg-surface px-3 outline-none print:hidden lg:static lg:z-auto lg:w-[28rem] lg:shrink-0 lg:border-l lg:border-line'

/**
 * Right panel: an opened day wins (you can edit a routine mid-workout), else the running workout.
 * Renders nothing when neither is open.
 */
export const GymPanel = ({ location, onCloseDay, onFinished }: Props) => {
  const uid = useUid()
  const session = useActiveSession(uid)
  const routines = useRoutines()
  const workouts = useWorkouts()

  const routine = routines.data?.find((r) => r.id === location.routineId)
  const day = routine?.days.find((d) => d.id === location.dayId)

  if (routine && day) {
    return (
      // key remounts per day so autoFocus moves focus in again; Escape closes while focus is inside.
      <aside
        key={day.id}
        role="dialog"
        aria-label={`Edit ${day.name}`}
        tabIndex={-1}
        autoFocus
        onKeyDown={(e) => e.key === 'Escape' && onCloseDay()}
        className={ASIDE}
      >
        <DayEditor key={day.id} routine={routine} day={day} onClose={onCloseDay} />
      </aside>
    )
  }

  if (!session) return null
  return (
    <aside aria-label="Workout in progress" className={ASIDE}>
      <ActiveSessionView session={session} history={workouts.data ?? []} onFinished={onFinished} />
    </aside>
  )
}
