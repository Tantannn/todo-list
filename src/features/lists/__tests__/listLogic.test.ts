import { describe, expect, it } from 'vitest'
import { listsHiddenFromSmart, sidebarLists } from '../listLogic'
import type { TaskList } from '../types'

const list = (id: string, over: Partial<TaskList> = {}): TaskList => ({
  id,
  name: id,
  emoji: null,
  color: null,
  createdAt: '2026-01-01T00:00:00Z',
  sections: [],
  pinned: false,
  archived: false,
  viewType: 'list',
  kind: 'task',
  showInSmart: true,
  ...over,
})

describe('listLogic', () => {
  it('buckets lists for the sidebar, archived beating pinned', () => {
    const b = sidebarLists([list('a'), list('p', { pinned: true }), list('x', { archived: true, pinned: true })])
    expect([b.pinned, b.regular, b.archived].map((g) => g.map((l) => l.id))).toEqual([['p'], ['a'], ['x']])
  })

  it('hides archived and "do not show" lists from smart views', () => {
    const hidden = listsHiddenFromSmart([list('a'), list('h', { showInSmart: false }), list('x', { archived: true })])
    expect([...hidden].sort()).toEqual(['h', 'x'])
  })
})
