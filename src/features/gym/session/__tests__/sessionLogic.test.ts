import { describe, expect, it } from 'vitest'
import {
  addExercises,
  addSet,
  adjustRest,
  countUndoneSets,
  finishSession,
  formatDuration,
  lastPerformance,
  parseBoundedNumber,
  previousLabel,
  reorderSessionExercises,
  replaceSessionExercise,
  restRemainingSec,
  startRest,
  startSession,
  updateSet,
} from '../sessionLogic'
import type { Routine, Workout } from '../../types'

const counterId = () => {
  let n = 0
  return () => `id${++n}`
}

const ROUTINE: Routine = {
  id: 'r1',
  name: 'PPL',
  createdAt: '2026-01-01T00:00:00Z',
  sortOrder: null,
  days: [
    {
      id: 'd1',
      name: 'Push',
      exercises: [
        {
          id: 'e',
          exerciseId: 'bench-press-barbell',
          name: 'Bench Press (Barbell)',
          restSec: 120,
          sets: [
            { kg: 60, reps: 10, durationSec: null, distanceM: null },
            { kg: 70, reps: 6, durationSec: null, distanceM: null },
          ],
        },
      ],
    },
  ],
}
const SOURCE = { routine: ROUTINE, day: ROUTINE.days[0] }

describe('session', () => {
  it('starts from a routine day with per-set targets prefilled', () => {
    const s = startSession(SOURCE, new Date(), counterId())
    expect(s).toMatchObject({ name: 'PPL · Push', routineId: 'r1', dayId: 'd1' })
    expect(s.exercises[0]).toMatchObject({ exerciseId: 'bench-press-barbell', restSec: 120 })
    expect(s.exercises[0].sets.map((x) => [x.weightKg, x.reps, x.isDone])).toEqual([
      [60, 10, false],
      [70, 6, false],
    ])
  })

  it('empty workout has no routine', () => {
    expect(startSession(null, new Date(), counterId())).toMatchObject({ routineId: null, dayId: null, exercises: [] })
  })

  it('new set copies previous weight/reps but not done', () => {
    const newId = counterId()
    let s = startSession(SOURCE, new Date(), newId)
    const ex = s.exercises[0]
    s = updateSet(s, ex.id, ex.sets[1].id, { durationSec: null, distanceM: null, isDone: true })
    s = addSet(s, ex.id, newId)
    expect(s.exercises[0].sets[2]).toMatchObject({ weightKg: 70, reps: 6, durationSec: null, distanceM: null, isDone: false })
  })

  it('adds picked exercises with one empty set', () => {
    const s = addExercises(startSession(null, new Date(), counterId()), [{ exerciseId: 'squat-barbell', name: 'Squat (Barbell)' }])
    expect(s.exercises[0]).toMatchObject({ exerciseId: 'squat-barbell', sets: [{ weightKg: null, reps: null }] })
  })

  it('finish keeps only done sets, counts undone and computes duration', () => {
    let s = startSession(SOURCE, new Date('2026-12-09T10:00:00Z'), counterId())
    const ex = s.exercises[0]
    s = updateSet(s, ex.id, ex.sets[0].id, { durationSec: null, distanceM: null, isDone: true })
    expect(countUndoneSets(s)).toBe(1)
    const w = finishSession(s, new Date('2026-12-09T10:45:30Z'))
    expect(w.durationSec).toBe(2730)
    expect(w.exercises[0].sets).toHaveLength(1)
    expect(w).toMatchObject({ routineId: 'r1', dayId: 'd1' })
  })

  it('drops exercises with no done sets', () => {
    expect(finishSession(startSession(SOURCE, new Date(), counterId())).exercises).toEqual([])
  })
})

describe('lastPerformance / previousLabel', () => {
  const workout = (name: string, weightKg: number, exerciseId?: string): Workout => ({
    id: name + weightKg,
    name: 'w',
    routineId: null,
    dayId: null,
    startedAt: '',
    finishedAt: '',
    durationSec: 0,
    exercises: [{ id: 'x', exerciseId, name, restSec: 90, sets: [{ id: 's', weightKg, reps: 5, durationSec: null, distanceM: null, isDone: true }] }],
  })

  it('falls back to name matching for legacy workouts, newest first', () => {
    const history = [workout('Squat', 100), workout('bench', 70), workout('Bench', 60)]
    expect(lastPerformance(history, { name: ' BENCH ' })?.[0].weightKg).toBe(70)
    expect(lastPerformance(history, { exerciseId: 'bench', name: 'Bench' })?.[0].weightKg).toBe(70)
    expect(lastPerformance(history, { name: 'Deadlift' })).toBeNull()
  })

  it('matches by id when both sides have one', () => {
    const history = [workout('Bench', 80, 'other'), workout('Bench', 60, 'bench')]
    expect(lastPerformance(history, { exerciseId: 'bench', name: 'Bench' })?.[0].weightKg).toBe(60)
  })

  it('labels by set position only', () => {
    const last = [{ id: 'a', weightKg: 60, reps: 10, durationSec: null, distanceM: null, isDone: true }]
    expect(previousLabel(last, 0)).toBe('60 × 10')
    expect(previousLabel(last, 1)).toBeNull()
    expect(previousLabel(null, 0)).toBeNull()
  })
})

describe('rest timer', () => {
  it('counts down from a deadline and adjusts without going below now', () => {
    const rest = startRest('Bench', 90, 0)
    expect(restRemainingSec(rest, 30_000)).toBe(60)
    expect(restRemainingSec(adjustRest(rest, 15, 30_000), 30_000)).toBe(75)
    expect(restRemainingSec(adjustRest(rest, -120, 30_000), 30_000)).toBe(0)
  })
})

describe('parseBoundedNumber', () => {
  it('clamps, rounds integers and maps empty to null', () => {
    expect(parseBoundedNumber('', 10, true)).toBeNull()
    expect(parseBoundedNumber('12', 10, true)).toBe(10)
    expect(parseBoundedNumber('2.6', 10, true)).toBe(3)
    expect(parseBoundedNumber('-1', 10, false)).toBe(0)
  })
})

describe('formatDuration', () => {
  it('formats m:ss and h:mm:ss', () => {
    expect(formatDuration(65)).toBe('1:05')
    expect(formatDuration(3725)).toBe('1:02:05')
  })
})

describe('replaceSessionExercise', () => {
  it('swaps the exercise, keeps ticked sets, and PREVIOUS follows the new exercise', () => {
    const base = addExercises(startSession(null, new Date(), counterId()), [{ exerciseId: 'a', name: 'A' }], () => 'e1')
    const s = updateSet(base, 'e1', 'e1', { durationSec: null, distanceM: null, isDone: true })
    const next = replaceSessionExercise(s, 'e1', { exerciseId: 'b', name: 'B' })
    expect(next.exercises[0]).toEqual({ ...s.exercises[0], exerciseId: 'b', name: 'B' })
    const history = [
      { exercises: [{ exerciseId: 'b', name: 'B', sets: [{ id: 'x', weightKg: 50, reps: 5, durationSec: null, distanceM: null, isDone: true }] }] },
    ] as unknown as Workout[]
    expect(lastPerformance(history, next.exercises[0])?.[0]?.weightKg).toBe(50)
  })
})

describe('reorderSessionExercises', () => {
  it('moves an exercise to the drop target', () => {
    const picks = [
      { exerciseId: 'a', name: 'A' },
      { exerciseId: 'b', name: 'B' },
    ]
    const s = addExercises(startSession(null), picks, counterId())
    const [first, second] = s.exercises.map((e) => e.id)
    expect(reorderSessionExercises(s, second, first).exercises.map((e) => e.name)).toEqual(['B', 'A'])
  })
})
