import { describe, expect, it } from 'vitest'
import {
  addSet,
  finishSession,
  formatDuration,
  lastPerformance,
  startSession,
  updateSet,
} from '../sessionLogic'
import type { Workout, WorkoutTemplate } from '../types'

const counterId = () => {
  let n = 0
  return () => `id${++n}`
}

const TEMPLATE: WorkoutTemplate = {
  id: 't1',
  name: 'Push',
  createdAt: '2026-01-01T00:00:00Z',
  exercises: [{ id: 'e', name: 'Bench', sets: 2 }],
}

describe('session', () => {
  it('starts from a template with empty sets', () => {
    const s = startSession(TEMPLATE, new Date(), counterId())
    expect(s.name).toBe('Push')
    expect(s.templateId).toBe('t1')
    expect(s.exercises[0].sets).toHaveLength(2)
  })

  it('new set copies previous weight/reps but not done', () => {
    const newId = counterId()
    let s = startSession(TEMPLATE, new Date(), newId)
    const ex = s.exercises[0]
    s = updateSet(s, ex.id, ex.sets[1].id, { weightKg: 60, reps: 8, isDone: true })
    s = addSet(s, ex.id, newId)
    expect(s.exercises[0].sets[2]).toMatchObject({ weightKg: 60, reps: 8, isDone: false })
  })

  it('finish keeps only done sets and computes duration', () => {
    let s = startSession(TEMPLATE, new Date('2026-12-09T10:00:00Z'), counterId())
    const ex = s.exercises[0]
    s = updateSet(s, ex.id, ex.sets[0].id, { weightKg: 50, reps: 10, isDone: true })
    const w = finishSession(s, new Date('2026-12-09T10:45:30Z'))
    expect(w.durationSec).toBe(2730)
    expect(w.exercises[0].sets).toHaveLength(1)
  })

  it('drops exercises with no done sets', () => {
    const s = startSession(TEMPLATE, new Date(), counterId())
    expect(finishSession(s).exercises).toEqual([])
  })
})

describe('lastPerformance', () => {
  const workout = (name: string, weightKg: number): Workout => ({
    id: name + weightKg,
    name: 'w',
    templateId: null,
    startedAt: '',
    finishedAt: '',
    durationSec: 0,
    exercises: [{ id: 'x', name, sets: [{ id: 's', weightKg, reps: 5, isDone: true }] }],
  })

  it('returns the newest match, case-insensitively', () => {
    const history = [workout('Squat', 100), workout('bench', 70), workout('Bench', 60)]
    expect(lastPerformance(history, ' BENCH ')?.[0].weightKg).toBe(70)
    expect(lastPerformance(history, 'Deadlift')).toBeNull()
  })
})

describe('formatDuration', () => {
  it('formats m:ss and h:mm:ss', () => {
    expect(formatDuration(65)).toBe('1:05')
    expect(formatDuration(3725)).toBe('1:02:05')
  })
})
