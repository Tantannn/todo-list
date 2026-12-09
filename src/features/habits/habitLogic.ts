import { addDays, toDayKey } from '@/core/dates'
import type { Frequency, Habit } from './types'

/** Local midnight of a 'YYYY-MM-DD' key. */
export const fromDayKey = (key: string): Date => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const shiftDayKey = (key: string, days: number): string => toDayKey(addDays(fromDayKey(key), days))

export const isDueOn = (frequency: Frequency, dayKey: string): boolean => {
  switch (frequency.kind) {
    case 'daily':
      return true
    case 'weekdays':
      return frequency.days.includes(fromDayKey(dayKey).getDay())
  }
}

/** Oldest-first list of the `n` days ending at `todayKey`. */
export const lastNDays = (todayKey: string, n: number): string[] =>
  Array.from({ length: n }, (_, i) => shiftDayKey(todayKey, i - n + 1))

/**
 * Consecutive checked due days ending today. Non-due days are skipped (never break a streak);
 * an unchecked today does not break it either, since the day is not over yet.
 */
export const currentStreak = (habit: Pick<Habit, 'frequency' | 'checkIns'>, todayKey: string): number => {
  const done = new Set(habit.checkIns)
  if (done.size === 0) return 0
  const earliest = [...done].sort()[0]
  let streak = 0
  let day = done.has(todayKey) ? todayKey : shiftDayKey(todayKey, -1)
  while (day >= earliest) {
    if (isDueOn(habit.frequency, day)) {
      if (!done.has(day)) break
      streak++
    }
    day = shiftDayKey(day, -1)
  }
  return streak
}

/** Longest run of consecutive checked due days up to and including today. */
export const bestStreak = (habit: Pick<Habit, 'frequency' | 'checkIns'>, todayKey: string): number => {
  const done = new Set(habit.checkIns)
  if (done.size === 0) return 0
  let best = 0
  let run = 0
  for (let day = [...done].sort()[0]; day <= todayKey; day = shiftDayKey(day, 1)) {
    if (!isDueOn(habit.frequency, day)) continue
    if (done.has(day)) {
      run++
      best = Math.max(best, run)
    } else if (day !== todayKey) {
      run = 0
    }
  }
  return best
}

export const describeFrequency = (frequency: Frequency): string => {
  switch (frequency.kind) {
    case 'daily':
      return 'Every day'
    case 'weekdays':
      return [...frequency.days]
        .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
        .map((d) => WEEKDAY_SHORT[d])
        .join(', ')
  }
}

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
/** Display order, Monday first. */
export const WEEKDAYS_MON_FIRST = [1, 2, 3, 4, 5, 6, 0] as const
