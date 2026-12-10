import { findLibraryExercise, legacyExerciseId, matchesExercise } from '../exercises/exerciseLogic'
import {
  DEFAULT_REST_SEC,
  MAX_SETS,
  type LegacyTemplate,
  type Routine,
  type RoutineDay,
  type RoutineExercise,
  type RoutineSet,
  type WorkoutExercise,
} from '../types'

type NewId = () => string
const defaultId: NewId = () => crypto.randomUUID()

export type ExercisePick = { readonly exerciseId: string; readonly name: string }

const EMPTY_SET: RoutineSet = { kg: null, reps: null, durationSec: null, distanceM: null }

/** Moves item at `index` by `delta`; out-of-range moves return the same array. */
export const moveItem = <T,>(items: readonly T[], index: number, delta: number): T[] => {
  const to = index + delta
  if (index < 0 || index >= items.length || to < 0 || to >= items.length) return [...items]
  const next = [...items]
  const [item] = next.splice(index, 1)
  next.splice(to, 0, item)
  return next
}

/** Moves the item with `activeId` to where `overId` sits (drag-and-drop drop). */
export const reorderById = <T extends { readonly id: string },>(items: readonly T[], activeId: string, overId: string): T[] => {
  const from = items.findIndex((i) => i.id === activeId)
  const to = items.findIndex((i) => i.id === overId)
  if (from < 0 || to < 0) return [...items]
  return moveItem(items, from, to - from)
}

// --- Routine order ---

const orderKey = (r: Routine) => r.sortOrder ?? Date.parse(r.createdAt)

/** Display order. New routines get sortOrder = now, so they land after reordered ones (small indexes). */
export const sortRoutines = (routines: readonly Routine[]): Routine[] =>
  [...routines].sort((a, b) => orderKey(a) - orderKey(b))

// --- Days ---

export const newDay = (name: string, newId = defaultId): RoutineDay => ({ id: newId(), name, exercises: [] })

export const nextDayName = (days: readonly RoutineDay[]) => `Day ${days.length + 1}`

export const patchDay = (days: readonly RoutineDay[], dayId: string, patch: Partial<Omit<RoutineDay, 'id'>>) =>
  days.map((d) => (d.id === dayId ? { ...d, ...patch } : d))

// --- Exercises in a day ---

export const newRoutineExercise = (pick: ExercisePick, newId = defaultId): RoutineExercise => ({
  id: newId(),
  exerciseId: pick.exerciseId,
  name: pick.name,
  restSec: DEFAULT_REST_SEC,
  sets: [EMPTY_SET],
})

export const patchExercise = (
  day: RoutineDay,
  exId: string,
  fn: (e: RoutineExercise) => RoutineExercise,
): RoutineDay => ({ ...day, exercises: day.exercises.map((e) => (e.id === exId ? fn(e) : e)) })

// --- From a workout back into a routine ---

/** Sets as they stand in the session become the targets. Legacy exercises without an id can't be saved. */
export const fromWorkoutExercises = (exercises: readonly WorkoutExercise[], newId = defaultId): RoutineExercise[] =>
  exercises.flatMap(({ exerciseId, name, restSec, sets }) =>
    exerciseId === undefined
      ? []
      : [
          {
            id: newId(),
            exerciseId,
            name,
            restSec,
            sets: sets.slice(0, MAX_SETS).map((s) => ({
              kg: s.weightKg,
              reps: s.reps,
              durationSec: s.durationSec,
              distanceM: s.distanceM,
            })),
          },
        ],
  )

/** Session exercises the day doesn't have yet (added or swapped in during the workout). */
export const exercisesNotInDay = (day: RoutineDay, exercises: readonly WorkoutExercise[]): WorkoutExercise[] =>
  exercises.filter((e) => !day.exercises.some((d) => matchesExercise(d, e)))

/** Swap which exercise this is; set targets and rest stay. */
export const replaceRoutineExercise = (e: RoutineExercise, pick: ExercisePick): RoutineExercise => ({
  ...e,
  exerciseId: pick.exerciseId,
  name: pick.name,
})

/** New set copies the previous one: the common case is straight sets. */
export const addRoutineSet = (e: RoutineExercise): RoutineExercise =>
  e.sets.length >= MAX_SETS ? e : { ...e, sets: [...e.sets, e.sets.at(-1) ?? EMPTY_SET] }

export const removeRoutineSet = (e: RoutineExercise, index: number): RoutineExercise => ({
  ...e,
  sets: e.sets.filter((_, i) => i !== index),
})

export const patchRoutineSet = (e: RoutineExercise, index: number, patch: Partial<RoutineSet>): RoutineExercise => ({
  ...e,
  sets: e.sets.map((s, i) => (i === index ? { ...s, ...patch } : s)),
})

// --- Migration from workoutTemplates ---

/** One-day routine; keeps the template id so re-running the migration overwrites instead of duplicating. */
export const templateToRoutine = (t: LegacyTemplate, newId = defaultId): Routine => ({
  id: t.id,
  name: t.name,
  createdAt: t.createdAt,
  sortOrder: null,
  days: [
    {
      id: newId(),
      name: t.name,
      exercises: t.exercises.map((e) => ({
        id: e.id,
        exerciseId: findLibraryExercise(e.name)?.id ?? legacyExerciseId(e.name),
        name: e.name,
        restSec: e.restSec,
        sets: Array.from({ length: e.sets }, () => ({ kg: e.targetKg, reps: e.targetReps, durationSec: null, distanceM: null })),
      })),
    },
  ],
})
