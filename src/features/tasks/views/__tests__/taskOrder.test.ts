import { describe, expect, it } from 'vitest'
import { keyboardSlot, respace, slotFromDrop, sortOrderForMove } from '../taskOrder'

const rows = [
  { id: 'a', sortOrder: 10 },
  { id: 'b', sortOrder: 20 },
  { id: 'c', sortOrder: 30 },
]
const single = (sortOrder: number) => ({ kind: 'single', sortOrder })
const noop = { kind: 'noop' }

describe('sortOrderForMove', () => {
  it('places between neighbours', () => {
    expect(sortOrderForMove(rows, 'c', 1)).toEqual(single(15))
    expect(sortOrderForMove(rows, 'a', 2)).toEqual(single(25))
  })

  it('places before the first and after the last', () => {
    expect(sortOrderForMove(rows, 'c', 0)).toEqual(single(9))
    expect(sortOrderForMove(rows, 'a', 3)).toEqual(single(31))
  })

  it('returns noop for no-op moves and unknown ids', () => {
    expect(sortOrderForMove(rows, 'b', 1)).toEqual(noop)
    expect(sortOrderForMove(rows, 'b', 2)).toEqual(noop)
    expect(sortOrderForMove(rows, 'z', 0)).toEqual(noop)
    expect(sortOrderForMove([rows[0]], 'a', 0)).toEqual(noop)
  })

  it('asks to re-space the group when neighbours are too close', () => {
    const tight = [
      { id: 'a', sortOrder: 1 },
      { id: 'b', sortOrder: 1 + 1e-9 },
      { id: 'c', sortOrder: 5 },
    ]
    expect(sortOrderForMove(tight, 'c', 1)).toEqual({
      kind: 'respace',
      writes: [
        { id: 'a', sortOrder: 1 },
        { id: 'c', sortOrder: 1025 },
        { id: 'b', sortOrder: 2049 },
      ],
    })
  })
})

describe('respace', () => {
  it('spaces evenly and handles empty input', () => {
    expect(respace(rows).map((w) => w.sortOrder)).toEqual([10, 1034, 2058])
    expect(respace([])).toEqual([])
  })
})

describe('keyboardSlot', () => {
  it('moves one step and stays put at the edges', () => {
    expect(sortOrderForMove(rows, 'b', keyboardSlot(rows, 'b', -1))).toEqual(single(9))
    expect(sortOrderForMove(rows, 'b', keyboardSlot(rows, 'b', 1))).toEqual(single(31))
    expect(sortOrderForMove(rows, 'a', keyboardSlot(rows, 'a', -1))).toEqual(noop)
    expect(sortOrderForMove(rows, 'c', keyboardSlot(rows, 'c', 1))).toEqual(noop)
  })
})

describe('slotFromDrop', () => {
  it('maps dnd-kit indices to insertion slots', () => {
    expect(sortOrderForMove(rows, 'a', slotFromDrop(0, 2))).toEqual(single(31))
    expect(sortOrderForMove(rows, 'c', slotFromDrop(2, 0))).toEqual(single(9))
    expect(sortOrderForMove(rows, 'b', slotFromDrop(1, 1))).toEqual(noop)
  })
})
