import { describe, expect, it } from 'vitest'
import { bestStreak, currentStreak, dayStatus, describeFrequency, lastNDays, shiftDayKey, weekStart, type Schedule } from '../habitLogic'
import type { Frequency } from '../types'

const DAILY: Frequency = { kind: 'daily' }
// 2026-12-07 is a Monday; 2026-12-10 a Thursday.
const MWF: Frequency = { kind: 'weekdays', days: [1, 3, 5] }
const START = '2026-01-01'
const habit = (frequency: Frequency, checkIns: string[], startDate = START): Schedule => ({ frequency, checkIns, startDate })

describe('day keys', () => {
  it('crosses month, year and leap boundaries', () => {
    expect(shiftDayKey('2026-01-01', -1)).toBe('2025-12-31')
    expect(shiftDayKey('2028-02-28', 1)).toBe('2028-02-29')
  })
  it('returns oldest-first days ending today', () => {
    expect(lastNDays('2026-12-02', 3)).toEqual(['2026-11-30', '2026-12-01', '2026-12-02'])
  })
  it('weekStart is the Monday', () => {
    expect(weekStart('2026-12-10')).toBe('2026-12-07')
    expect(weekStart('2026-12-13')).toBe('2026-12-07')
    expect(weekStart('2026-12-07')).toBe('2026-12-07')
  })
})

describe('dayStatus', () => {
  const today = '2026-12-10'
  it('weekdays: due on scheduled days, free otherwise, done when checked', () => {
    expect(dayStatus(habit(MWF, []), '2026-12-07', today)).toBe('due')
    expect(dayStatus(habit(MWF, []), '2026-12-08', today)).toBe('free')
    expect(dayStatus(habit(MWF, ['2026-12-08']), '2026-12-08', today)).toBe('done')
  })
  it('is free before the start date', () => {
    expect(dayStatus(habit(DAILY, [], '2026-12-08'), '2026-12-07', today)).toBe('free')
  })
  it('interval: due every N days from the start', () => {
    const h = habit({ kind: 'interval', everyDays: 3 }, [], '2026-12-01')
    expect(dayStatus(h, '2026-12-01', today)).toBe('due')
    expect(dayStatus(h, '2026-12-04', today)).toBe('due')
    expect(dayStatus(h, '2026-12-05', today)).toBe('free')
  })
  it('timesPerWeek: earlier gaps in the current week are not misses yet', () => {
    const h = habit({ kind: 'timesPerWeek', times: 2 }, ['2026-12-07'])
    expect(dayStatus(h, '2026-12-08', today)).toBe('free')
    expect(dayStatus(h, today, today)).toBe('due')
    expect(dayStatus(h, '2026-12-11', today)).toBe('due')
  })
  it('timesPerWeek: free once the week target is met, due in a failed past week', () => {
    expect(dayStatus(habit({ kind: 'timesPerWeek', times: 2 }, ['2026-12-07', '2026-12-09']), today, today)).toBe('free')
    expect(dayStatus(habit({ kind: 'timesPerWeek', times: 2 }, ['2026-12-01']), '2026-12-02', today)).toBe('due')
  })
})

describe('currentStreak', () => {
  it('is 0 with no check-ins', () => expect(currentStreak(habit(DAILY, []), '2026-12-09')).toBe(0))
  it('counts consecutive days including today', () => {
    expect(currentStreak(habit(DAILY, ['2026-12-07', '2026-12-08', '2026-12-09']), '2026-12-09')).toBe(3)
  })
  it('does not break while today is still unchecked', () => {
    expect(currentStreak(habit(DAILY, ['2026-12-07', '2026-12-08']), '2026-12-09')).toBe(2)
  })
  it('breaks on a missed day', () => {
    expect(currentStreak(habit(DAILY, ['2026-12-05', '2026-12-07', '2026-12-08']), '2026-12-08')).toBe(2)
  })
  it('is 0 when yesterday was missed', () => {
    expect(currentStreak(habit(DAILY, ['2026-12-06']), '2026-12-09')).toBe(0)
  })
  it('skips unscheduled weekdays', () => {
    const h = habit(MWF, ['2026-11-30', '2026-12-02', '2026-12-04', '2026-12-07'])
    expect(currentStreak(h, '2026-12-08')).toBe(4) // Tue, not due
    expect(currentStreak(h, '2026-12-09')).toBe(4) // Wed due, day not over
    expect(currentStreak(h, '2026-12-10')).toBe(0) // Wed missed
  })
  it('counts a check-in on an unscheduled day (regression: showed 0)', () => {
    expect(currentStreak(habit(MWF, ['2026-12-10']), '2026-12-10')).toBe(1)
    expect(currentStreak(habit(MWF, ['2026-12-04', '2026-12-05', '2026-12-07']), '2026-12-07')).toBe(3)
  })
  it('timesPerWeek: runs through met weeks, breaks in a failed one', () => {
    const met = habit({ kind: 'timesPerWeek', times: 2 }, ['2026-11-30', '2026-12-03', '2026-12-07'])
    expect(currentStreak(met, '2026-12-10')).toBe(3)
    const failed = habit({ kind: 'timesPerWeek', times: 2 }, ['2026-12-01', '2026-12-07'])
    expect(currentStreak(failed, '2026-12-10')).toBe(1)
  })
  it('interval: skips the days in between', () => {
    const h = habit({ kind: 'interval', everyDays: 2 }, ['2026-12-01', '2026-12-03', '2026-12-05', '2026-12-07', '2026-12-09'], '2026-12-01')
    expect(currentStreak(h, '2026-12-10')).toBe(5)
  })
})

describe('bestStreak', () => {
  it('finds the longest run', () => {
    expect(bestStreak(habit(DAILY, ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05', '2026-12-06']), '2026-12-09')).toBe(3)
  })
  it('respects weekday frequency across weekends', () => {
    expect(bestStreak(habit(MWF, ['2026-12-02', '2026-12-04', '2026-12-07', '2026-12-09']), '2026-12-09')).toBe(4)
  })
  it('includes a run ending today', () => {
    expect(bestStreak(habit(DAILY, ['2026-12-01', '2026-12-08', '2026-12-09']), '2026-12-09')).toBe(2)
  })
  it('is 0 with no check-ins', () => expect(bestStreak(habit(DAILY, []), '2026-12-09')).toBe(0))
})

describe('describeFrequency', () => {
  it('describes each kind', () => {
    expect(describeFrequency({ kind: 'weekdays', days: [0, 3, 1] })).toBe('Mon, Wed, Sun')
    expect(describeFrequency(DAILY)).toBe('Every day')
    expect(describeFrequency({ kind: 'timesPerWeek', times: 1 })).toBe('1 time a week')
    expect(describeFrequency({ kind: 'interval', everyDays: 3 })).toBe('Every 3 days')
  })
})
