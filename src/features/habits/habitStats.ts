import { toDayKey } from '@/core/dates'
import { dayStatus, fromDayKey, shiftDayKey, weekStart, type Schedule } from './habitLogic'
import type { Habit } from './types'

/** 'YYYY-MM' month keys, like day keys they compare lexicographically. */
export const monthOf = (dayKey: string): string => dayKey.slice(0, 7)

export const shiftMonth = (month: string, delta: number): string => {
  const [y, m] = month.split('-').map(Number)
  return toDayKey(new Date(y, m - 1 + delta, 1)).slice(0, 7)
}

const lastDayOf = (month: string): string => shiftDayKey(`${shiftMonth(month, 1)}-01`, -1)

/** 6 Sunday-first weeks covering the month, as day keys (leading/trailing days from neighbours). */
export const monthGrid = (month: string): string[] => {
  const first = `${month}-01`
  const start = shiftDayKey(first, -fromDayKey(first).getDay())
  return Array.from({ length: 42 }, (_, i) => shiftDayKey(start, i))
}

export type MonthStats = { readonly checkIns: number; readonly ratePct: number }

const pct = (got: number, expected: number) => (expected === 0 ? 0 : Math.round((got / expected) * 100))

/**
 * Check-ins in the month, and how much of what was expected (start date to today) got done.
 * Today only counts once it is checked: the day is not over. N-times-a-week habits are rated
 * per week (weeks straddling two months count in both); the current week only once its target is met.
 */
export const monthStats = (habit: Schedule, month: string, todayKey: string): MonthStats => {
  const checkIns = habit.checkIns.filter((d) => monthOf(d) === month).length
  const from = [`${month}-01`, habit.startDate].sort()[1]
  const to = [lastDayOf(month), todayKey].sort()[0]
  let expected = 0
  let got = 0
  if (habit.frequency.kind === 'timesPerWeek') {
    const { times } = habit.frequency
    for (let monday = weekStart(from); monday <= to; monday = shiftDayKey(monday, 7)) {
      const sunday = shiftDayKey(monday, 6)
      const done = habit.checkIns.filter((d) => d >= monday && d <= sunday).length
      if (weekStart(todayKey) === monday && done < times) continue
      expected += times
      got += Math.min(done, times)
    }
    return { checkIns, ratePct: pct(got, expected) }
  }
  const done = new Set(habit.checkIns)
  for (let day = from; day <= to; day = shiftDayKey(day, 1)) {
    const status = dayStatus(habit, day, todayKey, done)
    if (status === 'free' || (status === 'due' && day === todayKey)) continue
    expected++
    if (status === 'done') got++
  }
  return { checkIns, ratePct: pct(got, expected) }
}

export type DayProgress = { readonly due: number; readonly done: number }

/** For the week strip ring: habits expected or done that day. */
export const dayProgress = (habits: readonly Schedule[], dayKey: string, todayKey: string): DayProgress =>
  habits.reduce(
    (acc, h) => {
      const status = dayStatus(h, dayKey, todayKey)
      if (status === 'free') return acc
      return { due: acc.due + 1, done: acc.done + (status === 'done' ? 1 : 0) }
    },
    { due: 0, done: 0 },
  )

export type LogEntry = { readonly dayKey: string; readonly text: string }

/** Notes written in the month, newest first. */
export const monthNotes = (habit: Pick<Habit, 'notes'>, month: string): LogEntry[] =>
  Object.entries(habit.notes)
    .filter(([dayKey]) => monthOf(dayKey) === month)
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([dayKey, text]) => ({ dayKey, text }))
