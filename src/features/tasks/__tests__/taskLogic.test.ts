import { describe, expect, it } from 'vitest'
import { completionPatch, filterForView, groupTasks, reschedulePatch, skipPatch } from '../taskLogic'
import type { Task } from '../types'

const TODAY = new Date(2026, 11, 9, 12)

const task = (over: Partial<Task>): Task => ({
  id: over.title ?? 'x',
  title: 'x',
  notes: '',
  listId: null,
  dueDate: null,
  priority: 'none',
  isCompleted: false,
  completedAt: null,
  rrule: null,
  subtasks: [],
  tags: [],
  sortOrder: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  ...over,
})

describe('groupTasks', () => {
  it('buckets by due day and sorts high priority first', () => {
    const groups = groupTasks(
      [
        task({ title: 'later', dueDate: '2026-12-12' }),
        task({ title: 'late', dueDate: '2026-12-01' }),
        task({ title: 'low', dueDate: '2026-12-09', priority: 'low' }),
        task({ title: 'high', dueDate: '2026-12-09', priority: 'high' }),
        task({ title: 'free' }),
      ],
      TODAY,
    )
    expect(groups.map((g) => [g.id, g.tasks.map((t) => t.title)])).toEqual([
      ['overdue', ['late']],
      ['today', ['high', 'low']],
      ['upcoming', ['later']],
      ['noDate', ['free']],
    ])
  })
})

describe('filterForView', () => {
  const tasks = [
    task({ title: 'inbox' }),
    task({ title: 'listed', listId: 'L1', dueDate: '2026-12-09' }),
    task({ title: 'next', dueDate: '2026-12-15' }),
    task({ title: 'far', dueDate: '2027-02-01' }),
    task({ title: 'done', isCompleted: true, completedAt: '2026-12-08T00:00:00Z' }),
  ]
  const titles = (v: Parameters<typeof filterForView>[1]) =>
    filterForView(tasks, v, TODAY).map((t) => t.title)

  it('splits views correctly', () => {
    expect(titles({ kind: 'smart', view: 'inbox' })).toEqual(['inbox', 'next', 'far'])
    expect(titles({ kind: 'smart', view: 'today' })).toEqual(['listed'])
    expect(titles({ kind: 'smart', view: 'week' })).toEqual(['listed', 'next'])
    expect(titles({ kind: 'smart', view: 'completed' })).toEqual(['done'])
    expect(titles({ kind: 'list', listId: 'L1' })).toEqual(['listed'])
  })

  it('filters open tasks by tag', () => {
    const tagged = [task({ title: 'a', tags: ['work'] }), task({ title: 'b', tags: ['work'], isCompleted: true })]
    expect(filterForView(tagged, { kind: 'tag', tag: 'work' }, TODAY).map((t) => t.title)).toEqual(['a'])
  })
})

describe('completionPatch', () => {
  it('rolls a recurring task forward and resets subtasks', () => {
    const patch = completionPatch(
      task({
        dueDate: '2026-12-09',
        rrule: 'FREQ=DAILY',
        subtasks: [{ id: 's', title: 's', isCompleted: true }],
      }),
      TODAY,
    )
    expect(patch.dueDate).toBe('2026-12-10')
    expect(patch.isCompleted).toBeUndefined()
    expect(patch.subtasks?.[0].isCompleted).toBe(false)
  })

  it('completes and un-completes a normal task', () => {
    expect(completionPatch(task({}), TODAY).isCompleted).toBe(true)
    expect(completionPatch(task({ isCompleted: true }), TODAY)).toMatchObject({
      isCompleted: false,
      completedAt: null,
    })
  })
})

describe('groupTasks manual order', () => {
  it('sorts by sortOrder within a group before priority', () => {
    const [g] = groupTasks(
      [task({ title: 'b', priority: 'high', sortOrder: 2 }), task({ title: 'a', sortOrder: 1 })],
      TODAY,
    )
    expect(g.tasks.map((t) => t.title)).toEqual(['a', 'b'])
  })
})

describe('skipPatch', () => {
  it('moves a recurring task to the next occurrence without completing', () => {
    const patch = skipPatch(task({ dueDate: '2026-12-09', rrule: 'FREQ=WEEKLY' }), TODAY)
    expect(patch).toMatchObject({ dueDate: '2026-12-16' })
    expect(patch?.isCompleted).toBeUndefined()
  })

  it('returns null for non-repeating tasks', () => {
    expect(skipPatch(task({ dueDate: '2026-12-09' }), TODAY)).toBeNull()
  })
})

describe('reschedulePatch', () => {
  it('sets all-day dates relative to today and clears', () => {
    expect(reschedulePatch(task({}), 1, TODAY)).toEqual({ dueDate: '2026-12-10' })
    expect(reschedulePatch(task({ dueDate: '2026-12-01' }), null, TODAY)).toEqual({ dueDate: null })
  })

  it('keeps the time of a timed task', () => {
    const timed = new Date(2026, 11, 1, 9, 30).toISOString()
    const { dueDate } = reschedulePatch(task({ dueDate: timed }), 0, TODAY)
    expect(dueDate).toBe(new Date(2026, 11, 9, 9, 30).toISOString())
  })
})
