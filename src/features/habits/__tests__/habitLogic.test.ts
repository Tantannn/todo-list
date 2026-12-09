import { describe, expect, it } from 'vitest'
import { bestStreak, currentStreak, describeFrequency, isDueOn, lastNDays, shiftDayKey } from '../habitLogic'
import type { Frequency } from '../types'

const DAILY: Frequency = { kind: 'daily' }
// 2026-12-07 is a Monday.
const MWF: Frequency = { kind: 'weekdays', days: [1, 3, 5] }

describe('isDueOn', () => {
  it('daily is always due', () => expect(isDueOn(DAILY, '2026-12-06')).toBe(true))
  it('weekdays matches the local weekday', () => {
    expect(isDueOn(MWF, '2026-12-07')).toBe(true)
    expect(isDueOn(MWF, '2026-12-08')).toBe(false)
    expect(isDueOn(MWF, '2026-12-09')).toBe(true)
    expect(isDueOn(MWF, '2026-12-13')).toBe(false)
  })
})

describe('shiftDayKey / lastNDays', () => {
  it('crosses month, year and leap boundaries', () => {
    expect(shiftDayKey('2026-01-01', -1)).toBe('2025-12-31')
    expect(shiftDayKey('2028-02-28', 1)).toBe('2028-02-29')
  })
  it('returns oldest-first days ending today', () => {
    expect(lastNDays('2026-12-02', 3)).toEqual(['2026-11-30', '2026-12-01', '2026-12-02'])
  })
})

describe('currentStreak', () => {
  it('is 0 with no check-ins', () => {
    expect(currentStreak({ frequency: DAILY, checkIns: [] }, '2026-12-09')).toBe(0)
  })
  it('counts consecutive days including today', () => {
    const h = {
      frequency: DAILY,
      checkIns: ['2026-12-07', '2026-12-08', '2026-12-09'],
    }
    expect(currentStreak(h, '2026-12-09')).toBe(3)
  })
  it('does not break while today is still unchecked', () => {
    const h = { frequency: DAILY, checkIns: ['2026-12-07', '2026-12-08'] }
    expect(currentStreak(h, '2026-12-09')).toBe(2)
  })
  it('breaks on a missed day', () => {
    const h = {
      frequency: DAILY,
      checkIns: ['2026-12-05', '2026-12-07', '2026-12-08'],
    }
    expect(currentStreak(h, '2026-12-08')).toBe(2)
  })
  it('is 0 when yesterday was missed', () => {
    expect(currentStreak({ frequency: DAILY, checkIns: ['2026-12-06'] }, '2026-12-09')).toBe(0)
  })
  it('skips non-due weekdays', () => {
    const h = {
      frequency: MWF,
      checkIns: ['2026-11-30', '2026-12-02', '2026-12-04', '2026-12-07'],
    }
    expect(currentStreak(h, '2026-12-08')).toBe(4) // Tue, not due
    expect(currentStreak(h, '2026-12-09')).toBe(4) // Wed due, day not over
    expect(currentStreak(h, '2026-12-10')).toBe(0) // Wed missed
  })
  it('ignores check-ins on non-due days', () => {
    const h = {
      frequency: MWF,
      checkIns: ['2026-12-04', '2026-12-05', '2026-12-07'],
    }
    expect(currentStreak(h, '2026-12-07')).toBe(2)
  })
})

describe('bestStreak', () => {
  it('finds the longest run', () => {
    const h = {
      frequency: DAILY,
      checkIns: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05', '2026-12-06'],
    }
    expect(bestStreak(h, '2026-12-09')).toBe(3)
  })
  it('respects weekday frequency across weekends', () => {
    const h = {
      frequency: MWF,
      checkIns: ['2026-12-02', '2026-12-04', '2026-12-07', '2026-12-09'],
    }
    expect(bestStreak(h, '2026-12-09')).toBe(4)
  })
  it('includes a run ending today', () => {
    const h = {
      frequency: DAILY,
      checkIns: ['2026-12-01', '2026-12-08', '2026-12-09'],
    }
    expect(bestStreak(h, '2026-12-09')).toBe(2)
  })
  it('is 0 with no check-ins', () => {
    expect(bestStreak({ frequency: DAILY, checkIns: [] }, '2026-12-09')).toBe(0)
  })
})

describe('describeFrequency', () => {
  it('lists days Monday first', () => {
    expect(describeFrequency({ kind: 'weekdays', days: [0, 3, 1] })).toBe('Mon, Wed, Sun')
    expect(describeFrequency(DAILY)).toBe('Every day')
  })
})
