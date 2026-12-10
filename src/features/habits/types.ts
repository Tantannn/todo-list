import { z } from 'zod'
import { toDayKey } from '@/core/dates'

// Data colors (user-chosen habit colors), not theme tokens.
export const HABIT_COLORS = ['#30a46c', '#4772fa', '#e5484d', '#f5a524', '#8e4ec6', '#12a594'] as const

// One source for each numeric max: schema, inputs and messages all read these.
export const MAX_TIMES_PER_WEEK = 6
export const MAX_INTERVAL_DAYS = 365
export const MAX_GOAL_AMOUNT = 9999
export const MAX_GOAL_DAYS = 3650
export const MAX_REMINDERS = 5

const dayKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
export const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)

/** 0 = Sunday ... 6 = Saturday (Date#getDay). */
export const weekdaySchema = z.number().int().min(0).max(6)
export type Weekday = z.infer<typeof weekdaySchema>

export const frequencySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('daily') }),
  z.object({ kind: z.literal('weekdays'), days: z.array(weekdaySchema).min(1) }),
  /** Any N days in each Monday-first week. */
  z.object({ kind: z.literal('timesPerWeek'), times: z.number().int().min(1).max(MAX_TIMES_PER_WEEK) }),
  /** Every N days counted from the start date. */
  z.object({ kind: z.literal('interval'), everyDays: z.number().int().min(2).max(MAX_INTERVAL_DAYS) }),
])
export type Frequency = z.infer<typeof frequencySchema>

export const goalSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('all') }),
  z.object({
    kind: z.literal('amount'),
    target: z.number().int().min(1).max(MAX_GOAL_AMOUNT),
    unit: z.string().max(20),
  }),
])
export type Goal = z.infer<typeof goalSchema>

export const HABIT_SECTIONS = ['morning', 'afternoon', 'night', 'others'] as const
export type HabitSection = (typeof HABIT_SECTIONS)[number]

const habitObject = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string().nullable().default(null),
  /** One emoji, or null to show the name's first letter. */
  icon: z.string().nullable().default(null),
  frequency: frequencySchema,
  goal: goalSchema.default({ kind: 'all' }),
  /** Missing on habits made before start dates existed; filled in by habitSchema below. */
  startDate: dayKeySchema.optional(),
  /** Target number of check-in days; null = forever. */
  goalDays: z.number().int().min(1).max(MAX_GOAL_DAYS).nullable().default(null),
  section: z.enum(HABIT_SECTIONS).default('others'),
  /** Local 'HH:MM' times. */
  reminders: z.array(timeSchema).max(MAX_REMINDERS).default([]),
  /** Ask for a note right after a check-in. */
  autoLog: z.boolean().default(false),
  /** Completed day keys, unique. For amount goals a day joins only once it reaches the target. */
  checkIns: z.array(dayKeySchema).default([]),
  /** Partial progress toward goal.target, per day key. */
  amounts: z.record(z.string(), z.number()).default({}),
  /** Check-in notes keyed by the same day keys; a separate map so old check-ins need no migration. */
  notes: z.record(z.string(), z.string()).default({}),
  createdAt: z.string(),
  archived: z.boolean().default(false),
})

/** Old habits start on their creation day, or an earlier back-filled check-in. */
const defaultStart = (h: { createdAt: string; checkIns: readonly string[] }): string =>
  h.checkIns.reduce((min, d) => (d < min ? d : min), toDayKey(new Date(h.createdAt)))

export const habitSchema = habitObject.transform((h) => ({ ...h, startDate: h.startDate ?? defaultStart(h) }))
export type Habit = z.infer<typeof habitSchema>

/** What the create/edit dialog owns. */
export const habitSettingsSchema = habitObject
  .pick({ name: true, color: true, icon: true, frequency: true, goal: true, goalDays: true, section: true, reminders: true, autoLog: true })
  .extend({ name: z.string().trim().min(1).max(80), startDate: dayKeySchema })
export type HabitSettings = z.infer<typeof habitSettingsSchema>
