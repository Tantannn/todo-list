import { describe, expect, it } from 'vitest'
import { ancestorsOf, descendantIds, indexChildren, legacySubtaskMigration, rootsOf } from '../taskTree'
import type { Task } from '../../types'

const task = (id: string, over: Partial<Task> = {}): Task => ({
  id,
  title: id,
  kind: 'task',
  notes: '',
  listId: null,
  sectionId: null,
  parentId: null,
  comments: [],
  dueDate: null,
  priority: 'none',
  status: 'open',
  closedAt: null,
  pinned: false,
  deletedAt: null,
  rrule: null,
  subtasks: [],
  tags: [],
  sortOrder: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  ...over,
})

// a -> b -> c, a -> d
const tree = [
  task('a'),
  task('b', { parentId: 'a', sortOrder: 2 }),
  task('c', { parentId: 'b' }),
  task('d', { parentId: 'a', sortOrder: 1 }),
]

describe('taskTree', () => {
  it('indexes children in manual order', () => {
    expect(indexChildren(tree).get('a')?.map((t) => t.id)).toEqual(['d', 'b'])
  })

  it('keeps only rows whose parent is not shown', () => {
    expect(rootsOf(tree).map((t) => t.id)).toEqual(['a'])
    // Parent filtered out of the view (e.g. not due today): the child surfaces on its own.
    expect(rootsOf(tree.filter((t) => t.id !== 'b')).map((t) => t.id)).toEqual(['a', 'c'])
  })

  it('collects all descendants and survives cycles', () => {
    expect(descendantIds(tree, 'a').sort()).toEqual(['b', 'c', 'd'])
    const cycle = [task('x', { parentId: 'y' }), task('y', { parentId: 'x' })]
    expect(descendantIds(cycle, 'x')).toEqual(['y'])
  })

  it('lists ancestors root first', () => {
    expect(ancestorsOf(tree, tree[2]).map((t) => t.id)).toEqual(['a', 'b'])
  })

  it('plans deterministic child docs for legacy embedded subtasks', () => {
    const legacy = task('p', { subtasks: [{ id: 's1', title: 'one', isCompleted: true }, { id: 's2', title: 'two', isCompleted: false }] })
    const plan = legacySubtaskMigration([legacy, task('q')])
    expect(plan.parentIds).toEqual(['p'])
    expect(plan.creates.map((c) => [c.id, c.title, c.completed, c.sortOrder])).toEqual([
      ['p_s1', 'one', true, 1],
      ['p_s2', 'two', false, 2],
    ])
  })
})
