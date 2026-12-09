import { createRoutine, updateRoutine } from '../../gymRepo'
import { exercisesNotInDay, fromWorkoutExercises, newDay, patchDay } from '../../routineLogic'
import type { ActiveSession, Routine } from '../../types'

/**
 * Runs on Finish. Routine workout: offer to append exercises the day didn't have.
 * Empty workout: offer to save it as a new routine. Sets as they stand become the targets.
 */
export const offerRoutineSave = (uid: string, session: ActiveSession, routines: readonly Routine[]) => {
  if (session.exercises.length === 0) return

  if (session.routineId === null) {
    if (!confirm(`Save "${session.name}" as a new routine?`)) return
    const day = { ...newDay('Day 1'), exercises: fromWorkoutExercises(session.exercises) }
    createRoutine(uid, session.name, [day])
    return
  }

  // Routine or day deleted mid-workout: nothing to update.
  const routine = routines.find((r) => r.id === session.routineId)
  const day = routine?.days.find((d) => d.id === session.dayId)
  if (!routine || !day) return

  const added = exercisesNotInDay(day, session.exercises)
  if (added.length === 0) return
  const names = added.map((e) => e.name).join(', ')
  if (!confirm(`Add ${names} to ${routine.name} · ${day.name}?`)) return
  updateRoutine(uid, routine.id, {
    days: patchDay(routine.days, day.id, { exercises: [...day.exercises, ...fromWorkoutExercises(added)] }),
  })
}
