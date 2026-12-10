import { describe, expect, it } from 'vitest'
import { estimate1rm, exerciseOptions, exerciseSeries, overallStats, weeklyTotals } from '../progressLogic'
import type { Workout, WorkoutSet } from '../../types'

const set = (weightKg: number | null, reps = 5): WorkoutSet => ({
  id: `s${weightKg}`,
  weightKg,
  reps,
  durationSec: null, distanceM: null, isDone: true,
})

type Ex = [name: string, kgs: (number | null)[], exerciseId?: string]

const workout = (startedAt: string, exercises: Ex[]): Workout => ({
  id: startedAt,
  name: 'w',
  routineId: null,
  dayId: null,
  startedAt,
  finishedAt: startedAt,
  durationSec: 0,
  exercises: exercises.map(([name, kgs, exerciseId], i) => ({
    id: `e${i}`,
    exerciseId,
    name,
    restSec: 90,
    sets: kgs.map((k) => set(k)),
  })),
})

describe('progress series', () => {
  const history = [
    workout('2026-12-08', [['Bench', [70, 75]]]),
    workout('2026-12-05', [
      ['squat', [100]],
      [' bench ', [null]],
    ]),
    workout('2026-12-01', [['Bench', [60, 65]]]),
  ]

  it('lists distinct names case-insensitively, sorted', () => {
    expect(exerciseOptions(history).map((o) => o.name)).toEqual(['Bench', 'squat'])
  })

  it('takes the top set per workout, oldest first, skipping unweighted', () => {
    expect(exerciseSeries(history, { name: 'BENCH' }, 'topKg')).toEqual([
      { time: Date.parse('2026-12-01'), value: 65 },
      { time: Date.parse('2026-12-08'), value: 75 },
    ])
    expect(exerciseSeries(history, { name: 'bench' }, 'e1rmKg').map((p) => p.value)).toEqual([75.8, 87.5])
    expect(exerciseSeries(history, { name: 'bench' }, 'volumeKg').map((p) => p.value)).toEqual([625, 725])
  })

  it('folds legacy name-only entries into the id entry and charts both', () => {
    const mixed = [
      workout('2026-12-08', [['Bench Press (Barbell)', [80], 'bench-press-barbell']]),
      workout('2026-12-01', [['bench press (barbell)', [70]]]),
    ]
    const options = exerciseOptions(mixed)
    expect(options).toHaveLength(1)
    expect(options[0].exerciseId).toBe('bench-press-barbell')
    expect(exerciseSeries(mixed, options[0], 'topKg').map((p) => p.value)).toEqual([70, 80])
  })

  it('keeps different ids apart even with the same name', () => {
    const h = [workout('2026-12-08', [['Row', [50], 'a']]), workout('2026-12-01', [['Row', [40], 'b']])]
    expect(exerciseSeries(h, { exerciseId: 'a', name: 'Row' }, 'topKg').map((p) => p.value)).toEqual([50])
  })
})

describe('estimate1rm', () => {
  it('uses Epley for multiple reps', () => expect(estimate1rm(100, 5)).toBe(116.7))
  it('returns the lift itself for a single', () => expect(estimate1rm(100, 1)).toBe(100))
})

describe('weekly totals', () => {
  const now = new Date('2026-12-09T12:00:00') // a Wednesday
  const h = [
    workout('2026-12-08T10:00:00', [['Bench', [100, 100]]]),
    workout('2026-12-07T10:00:00', [['Squat', [50]]]),
    workout('2026-12-03T10:00:00', [['Bench', [60]]]),
    workout('2026-01-01T10:00:00', [['Bench', [60]]]),
  ]

  it('buckets by local Monday week, oldest first, with empty weeks', () => {
    const weeks = weeklyTotals(h, now, 3)
    expect(weeks.map((w) => w.workouts)).toEqual([0, 1, 2])
    expect(weeks[2].volumeKg).toBe(100 * 5 * 2 + 50 * 5)
    expect(new Date(weeks[2].time).getDay()).toBe(1)
  })

  it('summarises', () => {
    const weeks = weeklyTotals(h, now, 3)
    expect(overallStats(h, weeks)).toEqual({ totalWorkouts: 4, thisWeek: 2, avgPerWeek: 1, totalVolumeKg: 1850 })
  })
})
