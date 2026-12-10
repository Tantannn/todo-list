import { describe, expect, it } from 'vitest'
import {
  addRoutineSet,
  exercisesNotInDay,
  fromWorkoutExercises,
  moveItem,
  removeRoutineSet,
  reorderById,
  replaceRoutineExercise,
  sortRoutines,
  templateToRoutine,
} from '../routineLogic'
import { MAX_SETS, legacyTemplateSchema, type Routine, type RoutineExercise, type WorkoutExercise } from '../../types'

const ex = (sets: RoutineExercise['sets']): RoutineExercise => ({
  id: 'e',
  exerciseId: 'x',
  name: 'X',
  restSec: 90,
  sets,
})

describe('moveItem', () => {
  it('moves within bounds and ignores out-of-range moves', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c'])
    expect(moveItem(['a', 'b', 'c'], 2, -2)).toEqual(['c', 'a', 'b'])
    expect(moveItem(['a', 'b'], 0, -1)).toEqual(['a', 'b'])
  })
})

describe('routine sets', () => {
  it('new set copies the previous set', () => {
    expect(addRoutineSet(ex([{ kg: 50, reps: 8, durationSec: null, distanceM: null }])).sets).toEqual([
      { kg: 50, reps: 8, durationSec: null, distanceM: null },
      { kg: 50, reps: 8, durationSec: null, distanceM: null },
    ])
  })
  it('caps at MAX_SETS', () => {
    const full = ex(Array.from({ length: MAX_SETS }, () => ({ kg: 1, reps: 1, durationSec: null, distanceM: null })))
    expect(addRoutineSet(full).sets).toHaveLength(MAX_SETS)
  })
  it('removes by index', () => {
    expect(removeRoutineSet(ex([{ kg: 1, reps: 1, durationSec: null, distanceM: null }, { kg: 2, reps: 2, durationSec: null, distanceM: null }]), 0).sets).toEqual([{ kg: 2, reps: 2, durationSec: null, distanceM: null }])
  })
})

describe('templateToRoutine', () => {
  it('makes a one-day routine with per-set targets and library ids, keeping the template id', () => {
    const template = legacyTemplateSchema.parse({
      id: 't1',
      name: 'Push',
      createdAt: '2026-01-01',
      exercises: [
        { id: 'a', name: 'bench press (barbell)', sets: 2, targetReps: 8, targetKg: 60, restSec: 120 },
        { id: 'b', name: 'My Odd Lift', sets: 1, targetReps: 5 },
      ],
    })
    const r = templateToRoutine(template, () => 'day')
    expect(r).toMatchObject({ id: 't1', name: 'Push', createdAt: '2026-01-01' })
    expect(r.days).toHaveLength(1)
    const [bench, odd] = r.days[0].exercises
    expect(bench).toMatchObject({ exerciseId: 'bench-press-barbell', restSec: 120 })
    expect(bench.sets).toEqual([
      { kg: 60, reps: 8, durationSec: null, distanceM: null },
      { kg: 60, reps: 8, durationSec: null, distanceM: null },
    ])
    expect(odd).toMatchObject({ exerciseId: 'legacy:my odd lift', restSec: 90, sets: [{ kg: null, reps: 5, durationSec: null, distanceM: null }] })
  })
})

describe('reorderById', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
  it('moves the active item to the over position', () => {
    expect(reorderById(items, 'a', 'c').map((i) => i.id)).toEqual(['b', 'c', 'a'])
    expect(reorderById(items, 'c', 'a').map((i) => i.id)).toEqual(['c', 'a', 'b'])
  })
  it('keeps the order for unknown ids', () => {
    expect(reorderById(items, 'a', 'zz').map((i) => i.id)).toEqual(['a', 'b', 'c'])
  })
})

describe('replaceRoutineExercise', () => {
  it('swaps id and name but keeps set targets and rest', () => {
    const e = { ...ex([{ kg: 60, reps: 8, durationSec: null, distanceM: null }]), restSec: 120 }
    expect(replaceRoutineExercise(e, { exerciseId: 'y', name: 'Y' })).toEqual({ ...e, exerciseId: 'y', name: 'Y' })
  })
})

const workoutEx = (exerciseId: string | undefined, name: string): WorkoutExercise => ({
  id: `w-${name}`,
  exerciseId,
  name,
  restSec: 60,
  sets: [{ id: 's1', weightKg: 40, reps: 12, durationSec: null, distanceM: null, isDone: false }],
})

describe('workout back into a routine', () => {
  it('finds session exercises the day does not have', () => {
    const day = { id: 'd', name: 'Push', exercises: [ex([])] }
    const added = exercisesNotInDay(day, [workoutEx('x', 'X'), workoutEx('squat', 'Squat')])
    expect(added.map((e) => e.name)).toEqual(['Squat'])
  })
  it('copies current sets as targets and skips exercises without an id', () => {
    const out = fromWorkoutExercises([workoutEx('squat', 'Squat'), workoutEx(undefined, 'Old')], () => 'n')
    expect(out).toEqual([
      {
        id: 'n',
        exerciseId: 'squat',
        name: 'Squat',
        restSec: 60,
        sets: [{ kg: 40, reps: 12, durationSec: null, distanceM: null }],
      },
    ])
  })
})

describe('sortRoutines', () => {
  const r = (id: string, createdAt: string, sortOrder: number | null): Routine => ({ id, name: id, days: [], createdAt, sortOrder })
  it('puts dragged (indexed) routines first, then by createdAt / creation time', () => {
    const old = r('old', '2026-01-01T00:00:00Z', null)
    const fresh = r('fresh', '2026-06-01T00:00:00Z', Date.parse('2026-06-01T00:00:00Z'))
    const moved = r('moved', '2026-03-01T00:00:00Z', 0)
    expect(sortRoutines([fresh, old, moved]).map((x) => x.id)).toEqual(['moved', 'old', 'fresh'])
  })
})
