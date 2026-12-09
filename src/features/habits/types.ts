import { z } from 'zod'

// Data colors (user-chosen habit colors), not theme tokens.
export const HABIT_COLORS = ['#30a46c', '#4772fa', '#e5484d', '#f5a524', '#8e4ec6', '#12a594'] as const

/** 0 = Sunday ... 6 = Saturday (Date#getDay). */
export const weekdaySchema = z.number().int().min(0).max(6)
export type Weekday = z.infer<typeof weekdaySchema>

export const frequencySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('daily') }),
  z.object({
    kind: z.literal('weekdays'),
    days: z.array(weekdaySchema).min(1),
  }),
])
export type Frequency = z.infer<typeof frequencySchema>

export const habitSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string().nullable().default(null),
  frequency: frequencySchema,
  /** Local 'YYYY-MM-DD' day keys, unique. */
  checkIns: z.array(z.string()).default([]),
  createdAt: z.string(),
  archived: z.boolean().default(false),
})
export type Habit = z.infer<typeof habitSchema>
