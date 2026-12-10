import { dayStatus, lastNDays, shiftDayKey } from './habitLogic'
import type { Habit } from './types'

/** How far ahead notifications are planned; re-planned every time the app opens or habits change. */
export const REMINDER_HORIZON_DAYS = 7

export type HabitReminderInput = {
  readonly id: string
  readonly name: string
  readonly times: readonly string[]
  readonly days: readonly string[]
}

/** Active habits with reminder times -> the upcoming days each one is still due (not done, not free). */
export const toRemindableHabits = (habits: readonly Habit[], todayKey: string): HabitReminderInput[] => {
  const horizon = lastNDays(shiftDayKey(todayKey, REMINDER_HORIZON_DAYS - 1), REMINDER_HORIZON_DAYS)
  return habits
    .filter((h) => !h.archived && h.reminders.length > 0)
    .map((h) => {
      const done = new Set(h.checkIns)
      return {
        id: h.id,
        name: h.name,
        times: h.reminders,
        days: horizon.filter((day) => dayStatus(h, day, todayKey, done) === 'due'),
      }
    })
}
