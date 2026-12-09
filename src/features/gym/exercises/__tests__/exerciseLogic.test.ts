import { describe, expect, it } from 'vitest'
import { EXERCISE_LIBRARY } from '../exerciseLibrary'
import { filterExercises, findLibraryExercise, matchesExercise } from '../exerciseLogic'

describe('exercise library', () => {
  it('has unique ids', () => {
    expect(new Set(EXERCISE_LIBRARY.map((e) => e.id)).size).toBe(EXERCISE_LIBRARY.length)
  })
})

describe('filterExercises', () => {
  it('matches every query word, any order, case-insensitively', () => {
    const names = filterExercises(EXERCISE_LIBRARY, { query: 'barbell BENCH', muscle: null, equipment: null }).map(
      (e) => e.name,
    )
    expect(names).toContain('Bench Press (Barbell)')
    expect(names).toContain('Incline Bench Press (Barbell)')
    expect(names).not.toContain('Bench Press (Dumbbell)')
  })

  it('filters by muscle and equipment', () => {
    const res = filterExercises(EXERCISE_LIBRARY, { query: '', muscle: 'biceps', equipment: 'cable' })
    expect(res.length).toBeGreaterThan(0)
    expect(res.every((e) => e.muscle === 'biceps' && e.equipment === 'cable')).toBe(true)
  })
})

describe('matchesExercise', () => {
  it('uses ids when both have one, else names', () => {
    expect(matchesExercise({ exerciseId: 'a', name: 'X' }, { exerciseId: 'b', name: 'X' })).toBe(false)
    expect(matchesExercise({ name: ' x ' }, { exerciseId: 'b', name: 'X' })).toBe(true)
  })

  it('finds library entries by exact name', () => {
    expect(findLibraryExercise('squat (barbell)')?.id).toBe('squat-barbell')
    expect(findLibraryExercise('squat')).toBeUndefined()
  })
})
