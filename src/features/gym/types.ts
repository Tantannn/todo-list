import { z } from 'zod'

export const gymTabSchema = z.enum(['workout', 'templates', 'history'])
export type GymTab = z.infer<typeof gymTabSchema>

/** Shared by inputs, schema and clamping. */
export const MAX_WEIGHT_KG = 1000
export const MAX_REPS = 999
export const MAX_TEMPLATE_SETS = 20

export const templateExerciseSchema = z.object({
  id: z.string(),
  name: z.string(),
  sets: z.number().int().min(1).max(MAX_TEMPLATE_SETS).default(3),
})
export type TemplateExercise = z.infer<typeof templateExerciseSchema>

export const templateSchema = z.object({
  id: z.string(),
  name: z.string(),
  exercises: z.array(templateExerciseSchema).default([]),
  createdAt: z.string(),
})
export type WorkoutTemplate = z.infer<typeof templateSchema>

export const setSchema = z.object({
  id: z.string(),
  weightKg: z.number().min(0).max(MAX_WEIGHT_KG).nullable(),
  reps: z.number().int().min(0).max(MAX_REPS).nullable(),
  isDone: z.boolean(),
})
export type WorkoutSet = z.infer<typeof setSchema>

export const workoutExerciseSchema = z.object({
  id: z.string(),
  name: z.string(),
  sets: z.array(setSchema),
})
export type WorkoutExercise = z.infer<typeof workoutExerciseSchema>

/** In-progress session: lives on the device until finished. */
export const activeSessionSchema = z.object({
  id: z.string(),
  name: z.string(),
  templateId: z.string().nullable(),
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
