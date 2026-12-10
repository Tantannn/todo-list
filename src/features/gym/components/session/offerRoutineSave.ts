import { createRoutine, updateRoutine } from '../../data/gymRepo'
import { exercisesNotInDay, fromWorkoutExercises, newDay, patchDay } from '../../routines/routineLogic'
import type { ActiveSession, Routine } from '../../types'

export type RoutineSaveOffer = { readonly question: string; readonly apply: () => void }

/**
 * What Finish should offer, if anything. Routine workout: append exercises the day didn't have.
 * Empty workout: save it as a new routine. Sets as they stand become the targets.
 */
export const routineSaveOffer = (
  uid: string,
  session: ActiveSession,
  routines: readonly Routine[],
): RoutineSaveOffer | null => {
  if (session.exercises.length === 0) return null

  if (session.routineId === null) {
    return {
      question: `Save "${session.name}" as a new routine?`,
      apply: () => {
        const day = { ...newDay('Day 1'), exercises: fromWorkoutExercises(session.exercises) }
        createRoutine(uid, session.name, [day])
      },
    }
  }

  // Routine or day deleted mid-workout: nothing to update.
  const routine = routines.find((r) => r.id === session.routineId)
  const day = routine?.days.find((d) => d.id === session.dayId)
  if (!routine || !day) return null

  const added = exercisesNotInDay(day, session.exercises)
  if (added.length === 0) return null
  const names = added.map((e) => e.name).join(', ')
  return {
    question: `Add ${names} to ${routine.name} · ${day.name}?`,
    apply: () =>
      updateRoutine(uid, routine.id, {
        days: patchDay(routine.days, day.id, { exercises: [...day.exercises, ...fromWorkoutExercises(added)] }),
      }),
  }
}
