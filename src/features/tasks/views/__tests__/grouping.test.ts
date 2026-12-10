import { describe, expect, it } from 'vitest'
import { buildGroups, groupDefaults, groupBySection, NOT_SECTIONED_ID, viewDefaults } from '../grouping'
import type { Task } from '../../types'

const TODAY = new Date(2026, 11, 9, 12)

const task = (over: Partial<Task>): Task => ({
  id: over.title ?? 'x',
  title: 'x',
  kind: 'task',
  notes: '',
  listId: 'L1',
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

const sections = [
  { id: 's1', name: 'Work' },
  { id: 's2', name: 'Empty' },
]

describe('groupBySection', () => {
  it('puts unsectioned and orphaned tasks first, keeps empty sections, sorts by sortOrder', () => {
    const groups = groupBySection(
      [
        task({ title: 'b', sectionId: 's1', sortOrder: 2 }),
        task({ title: 'a', sectionId: 's1', sortOrder: 1 }),
        task({ title: 'loose' }),
        task({ title: 'orphan', sectionId: 'deleted' }),
      ],
      sections,
    )
    expect(groups.map((g) => [g.id, g.tasks.map((t) => t.title)])).toEqual([
      [NOT_SECTIONED_ID, ['loose', 'orphan']],
      ['s1', ['a', 'b']],
      ['s2', []],
    ])
  })
})

describe('buildGroups', () => {
  it('tags date groups with their bucket', () => {
    const [g] = buildGroups([task({ dueDate: '2026-12-09' })], { kind: 'date' }, [], TODAY)
    expect(g.source).toEqual({ kind: 'date', bucket: 'today' })
  })
})

describe('groupDefaults', () => {
  const list = { kind: 'list', listId: 'L1' } as const
  const inbox = { kind: 'smart', view: 'inbox' } as const

  it('section "+" adds to that section of the list', () => {
    expect(groupDefaults(list, { kind: 'section', section: sections[0] }, TODAY)).toMatchObject({
      listId: 'L1',
      sectionId: 's1',
    })
  })

  it('date "+" sets the bucket due date; Overdue and flat cannot add', () => {
    expect(groupDefaults(inbox, { kind: 'date', bucket: 'today' }, TODAY)?.dueDate).toBe('2026-12-09')
    expect(groupDefaults(inbox, { kind: 'date', bucket: 'upcoming' }, TODAY)?.dueDate).toBe('2026-12-10')
    expect(groupDefaults(inbox, { kind: 'date', bucket: 'noDate' }, TODAY)?.dueDate).toBeNull()
    expect(groupDefaults(inbox, { kind: 'date', bucket: 'overdue' }, TODAY)).toBeNull()
    expect(groupDefaults(inbox, { kind: 'flat' }, TODAY)).toBeNull()
  })

  it('view defaults carry the tag of a tag view', () => {
    expect(viewDefaults({ kind: 'tag', tag: 'home' }, TODAY).tags).toEqual(['home'])
  })
})
