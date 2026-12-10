import { addDays, toDayKey } from '@/core/dates'
import type { Frequency, Habit, HabitSection } from './types'

/** Local midnight of a 'YYYY-MM-DD' key. */
export const fromDayKey = (key: string): Date => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const shiftDayKey = (key: string, days: number): string => toDayKey(addDays(fromDayKey(key), days))

/** Whole days from a to b; rounding absorbs DST-shortened days. */
export const daysBetween = (a: string, b: string): number =>
  Math.round((fromDayKey(b).getTime() - fromDayKey(a).getTime()) / 86_400_000)

/** Monday of the week containing the day. */
export const weekStart = (day: string): string => shiftDayKey(day, -((fromDayKey(day).getDay() + 6) % 7))

/** Oldest-first list of the `n` days ending at `todayKey`. */
export const lastNDays = (todayKey: string, n: number): string[] =>
  Array.from({ length: n }, (_, i) => shiftDayKey(todayKey, i - n + 1))

export type Schedule = Pick<Habit, 'frequency' | 'startDate' | 'checkIns'>

/**
 * done = checked in (counts even on an unscheduled day); free = nothing expected (before start,
 * not scheduled, weekly target met, or an earlier gap in a week still in progress); due = expected.
 */
export type DayStatus = 'done' | 'due' | 'free'

export const dayStatus = (
  habit: Schedule,
  day: string,
  todayKey: string,
  done: ReadonlySet<string> = new Set(habit.checkIns),
): DayStatus => {
  if (done.has(day)) return 'done'
  if (day < habit.startDate) return 'free'
  const f = habit.frequency
  switch (f.kind) {
    case 'daily':
      return 'due'
    case 'weekdays':
      return f.days.includes(fromDayKey(day).getDay()) ? 'due' : 'free'
    case 'interval':
      return daysBetween(habit.startDate, day) % f.everyDays === 0 ? 'due' : 'free'
    case 'timesPerWeek': {
      const monday = weekStart(day)
      const sunday = shiftDayKey(monday, 6)
      const doneInWeek = habit.checkIns.filter((d) => d >= monday && d <= sunday).length
      if (doneInWeek >= f.times) return 'free'
      if (day < todayKey && weekStart(todayKey) === monday) return 'free'
      return 'due'
    }
  }
}

const earliestOf = (keys: readonly string[]): string => keys.reduce((min, d) => (d < min ? d : min))

/**
 * Check-in days in the unbroken run ending today. Free days are skipped; an unchecked
 * today does not break the run either, since the day is not over yet.
 */
export const currentStreak = (habit: Schedule, todayKey: string): number => {
  if (habit.checkIns.length === 0) return 0
  const done = new Set(habit.checkIns)
  const earliest = earliestOf(habit.checkIns)
  let streak = 0
  for (let day = done.has(todayKey) ? todayKey : shiftDayKey(todayKey, -1); day >= earliest; day = shiftDayKey(day, -1)) {
    const status = dayStatus(habit, day, todayKey, done)
    if (status === 'due') break
    if (status === 'done') streak++
  }
  return streak
}

/** Longest run of check-in days up to and including today. */
export const bestStreak = (habit: Schedule, todayKey: string): number => {
  if (habit.checkIns.length === 0) return 0
  const done = new Set(habit.checkIns)
  let best = 0
  let run = 0
  for (let day = earliestOf(habit.checkIns); day <= todayKey; day = shiftDayKey(day, 1)) {
    const status = dayStatus(habit, day, todayKey, done)
    if (status === 'done') best = Math.max(best, ++run)
    else if (status === 'due' && day !== todayKey) run = 0
  }
  return best
}

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
/** Display order, Monday first. */
export const WEEKDAYS_MON_FIRST = [1, 2, 3, 4, 5, 6, 0] as const

export const describeFrequency = (frequency: Frequency): string => {
  switch (frequency.kind) {
    case 'daily':
      return 'Every day'
    case 'weekdays':
      return [...frequency.days]
        .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
        .map((d) => WEEKDAY_SHORT[d])
        .join(', ')
    case 'timesPerWeek':
      return `${frequency.times} ${frequency.times === 1 ? 'time' : 'times'} a week`
    case 'interval':
      return `Every ${frequency.everyDays} days`
  }
}

export const SECTION_LABELS = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  night: 'Night',
  others: 'Others',
} as const satisfies Record<HabitSection, string>
