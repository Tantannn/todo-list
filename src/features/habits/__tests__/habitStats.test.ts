import { describe, expect, it } from 'vitest'
import { dayProgress, monthGrid, monthNotes, monthOf, monthStats, shiftMonth } from '../habitStats'
import type { Frequency } from '../types'

const DAILY: Frequency = { kind: 'daily' }
// 2026-12-07 is a Monday.
const MWF: Frequency = { kind: 'weekdays', days: [1, 3, 5] }
const NOV_1 = '2026-11-01'

describe('month keys', () => {
  it('monthOf takes the YYYY-MM prefix', () => expect(monthOf('2026-12-09')).toBe('2026-12'))
  it('shiftMonth crosses years', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
  })
})

describe('monthGrid', () => {
  it('starts on the Sunday on/before the 1st and has 42 days', () => {
    const grid = monthGrid('2026-12') // Dec 1 2026 is a Tuesday
    expect(grid).toHaveLength(42)
    expect(grid[0]).toBe('2026-11-29')
    expect(grid[2]).toBe('2026-12-01')
    expect(grid[41]).toBe('2027-01-09')
  })
})

describe('monthStats', () => {
  it('counts check-ins in the month; an unchecked today is not a miss yet', () => {
    const h = { frequency: DAILY, startDate: NOV_1, checkIns: ['2026-11-30', '2026-12-01', '2026-12-03'] }
    // Dec 1..3 expected (today Dec 4 open), 2 done.
    expect(monthStats(h, '2026-12', '2026-12-04')).toEqual({ checkIns: 2, ratePct: 67 })
  })
  it('counts due weekdays plus extra check-ins', () => {
    const h = { frequency: MWF, startDate: NOV_1, checkIns: ['2026-12-07', '2026-12-08'] }
    // Due Dec 2,4,7 + extra Tue 8 = 4 (Wed 9 is today, open); 2 done.
    expect(monthStats(h, '2026-12', '2026-12-09')).toEqual({ checkIns: 2, ratePct: 50 })
  })
  it('ignores days before the start date', () => {
    const h = { frequency: DAILY, startDate: '2026-12-08', checkIns: ['2026-12-08'] }
    expect(monthStats(h, '2026-12', '2026-12-09')).toEqual({ checkIns: 1, ratePct: 100 })
  })
  it('is 0% for a future month', () => {
    expect(monthStats({ frequency: DAILY, startDate: NOV_1, checkIns: [] }, '2027-01', '2026-12-09').ratePct).toBe(0)
  })
  it('rates N-times-a-week per week, skipping an unmet current week', () => {
    const weekly: Frequency = { kind: 'timesPerWeek', times: 2 }
    const met = { frequency: weekly, startDate: NOV_1, checkIns: ['2026-12-01', '2026-12-02', '2026-12-08'] }
    expect(monthStats(met, '2026-12', '2026-12-10').ratePct).toBe(100)
    const half = { frequency: weekly, startDate: NOV_1, checkIns: ['2026-12-01', '2026-12-08'] }
    expect(monthStats(half, '2026-12', '2026-12-10').ratePct).toBe(50)
  })
})

describe('dayProgress', () => {
  it('counts expected habits and how many were done', () => {
    const habits = [
      { frequency: DAILY, startDate: NOV_1, checkIns: ['2026-12-08'] },
      { frequency: DAILY, startDate: NOV_1, checkIns: [] },
      { frequency: MWF, startDate: NOV_1, checkIns: [] }, // not due Tue
      { frequency: MWF, startDate: NOV_1, checkIns: ['2026-12-08'] }, // not due, but done
    ]
    expect(dayProgress(habits, '2026-12-08', '2026-12-10')).toEqual({ due: 3, done: 2 })
  })
})

describe('monthNotes', () => {
  it('returns the month notes newest first', () => {
    const notes = { '2026-11-30': 'old', '2026-12-01': 'a', '2026-12-05': 'b' }
    expect(monthNotes({ notes }, '2026-12')).toEqual([
      { dayKey: '2026-12-05', text: 'b' },
      { dayKey: '2026-12-01', text: 'a' },
    ])
  })
})
