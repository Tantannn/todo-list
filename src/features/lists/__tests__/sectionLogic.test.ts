import { describe, expect, it } from 'vitest'
import { insertSection, removeSection, renameSection } from '../sectionLogic'

const A = { id: 'a', name: 'A' }
const B = { id: 'b', name: 'B' }
const N = { id: 'n', name: 'New' }

describe('sectionLogic', () => {
  it('inserts at an index, clamped to the ends', () => {
    expect(insertSection([A, B], N, 1).map((s) => s.id)).toEqual(['a', 'n', 'b'])
    expect(insertSection([A, B], N, -1).map((s) => s.id)).toEqual(['n', 'a', 'b'])
    expect(insertSection([A, B], N, 9).map((s) => s.id)).toEqual(['a', 'b', 'n'])
  })

  it('renames and removes by id', () => {
    expect(renameSection([A, B], 'b', 'Bee')).toEqual([A, { id: 'b', name: 'Bee' }])
    expect(removeSection([A, B], 'a')).toEqual([B])
  })
})
