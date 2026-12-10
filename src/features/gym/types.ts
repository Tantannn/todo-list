import { z } from 'zod'
import { EQUIPMENT, MUSCLES } from './exercises/exerciseLibrary'
import { MAX_DURATION_SEC } from './progress/trackLogic'

export const gymTabSchema = z.enum(['workout', 'history'])
export type GymTab = z.infer<typeof gymTabSchema>

/** Day being edited, kept in the URL so reload returns to it. */
export type GymLocation = { readonly routineId?: string; readonly dayId?: string }

/** Shared by inputs, schema and clamping. */
export const MAX_WEIGHT_KG = 1000
export const MAX_REPS = 999
export const MAX_SETS = 20
export const MAX_REST_SEC = 600
export const DEFAULT_REST_SEC = 90
export const REST_STEP_SEC = 15

const restSecSchema = z.number().int().min(0).max(MAX_REST_SEC).default(DEFAULT_REST_SEC)
const kgSchema = z.number().min(0).max(MAX_WEIGHT_KG).nullable()
const repsSchema = z.number().int().min(0).max(MAX_REPS).nullable()
// Added later: default so older docs still parse. Seconds / metres.
const durationSchema = z.number().int().min(0).max(MAX_DURATION_SEC).nullable().default(null)
const distanceSchema = z.number().min(0).max(1_000_000).nullable().default(null)

// --- Routines: users/{uid}/routines/{id} ---

export const routineSetSchema = z.object({
  kg: kgSchema,
  reps: repsSchema,
  durationSec: durationSchema,
  distanceM: distanceSchema,
})
export type RoutineSet = z.infer<typeof routineSetSchema>

export const routineExerciseSchema = z.object({
  id: z.string(),
  exerciseId: z.string(),
  name: z.string(),
  restSec: restSecSchema,
  sets: z.array(routineSetSchema).max(MAX_SETS).default([]),
})
export type RoutineExercise = z.infer<typeof routineExerciseSchema>

export const routineDaySchema = z.object({
  id: z.string(),
  name: z.string(),
  exercises: z.array(routineExerciseSchema).default([]),
})
export type RoutineDay = z.infer<typeof routineDaySchema>

export const routineSchema = z.object({
  id: z.string(),
  name: z.string(),
  days: z.array(routineDaySchema).default([]),
  createdAt: z.string(),
  /** Set by drag reorder; older routines without one sort by createdAt. */
  sortOrder: z.number().nullable().default(null),
})
export type Routine = z.infer<typeof routineSchema>

/** Legacy users/{uid}/workoutTemplates — read only by the one-time migration. */
export const legacyTemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
  exercises: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        sets: z.number().int().min(1).max(MAX_SETS).catch(3),
        targetReps: repsSchema.catch(null).default(null),
        targetKg: kgSchema.catch(null).default(null),
        restSec: restSecSchema.catch(DEFAULT_REST_SEC),
      }),
    )
    .default([]),
  createdAt: z.string(),
})
export type LegacyTemplate = z.infer<typeof legacyTemplateSchema>

// --- Sessions and history ---

export const setSchema = z.object({
  id: z.string(),
  weightKg: kgSchema,
  reps: repsSchema,
  durationSec: durationSchema,
  distanceM: distanceSchema,
  isDone: z.boolean(),
})
export type WorkoutSet = z.infer<typeof setSchema>

export const workoutExerciseSchema = z.object({
  id: z.string(),
  /** Missing on workouts logged before the exercise library existed; match those by name. */
  exerciseId: z.string().optional(),
  name: z.string(),
  sets: z.array(setSchema),
  restSec: restSecSchema,
})
export type WorkoutExercise = z.infer<typeof workoutExerciseSchema>

/** In-progress session: lives on the device until finished. */
export const activeSessionSchema = z.object({
  id: z.string(),
  name: z.string(),
  routineId: z.string().nullable().default(null),
  dayId: z.string().nullable().default(null),
  startedAt: z.string(),
  exercises: z.array(workoutExerciseSchema),
})
export type ActiveSession = z.infer<typeof activeSessionSchema>

/** Finished session: stored in Firestore. */
export const workoutSchema = activeSessionSchema.extend({
  finishedAt: z.string(),
  durationSec: z.number().int().min(0),
})
export type Workout = z.infer<typeof workoutSchema>

/** What identifies an exercise across routines, sessions and history. */
export type ExerciseRef = { readonly exerciseId?: string; readonly name: string }

// --- Custom exercises: users/{uid}/customExercises/{id} ---

export const customExerciseSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  muscle: z.enum(MUSCLES).catch('full_body'),
  equipment: z.enum(EQUIPMENT).catch('other'),
  createdAt: z.string(),
})
export type CustomExercise = z.infer<typeof customExerciseSchema>
