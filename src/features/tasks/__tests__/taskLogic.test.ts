import { describe, expect, it } from 'vitest'
import { canConvert, completedInView, completionPatch, convertPatch, expiredTrash, filterForView, groupTasks, reschedulePatch, skipPatch, wontDoPatch } from '../taskLogic'
import { taskSchema, type Task } from '../types'

const TODAY = new Date(2026, 11, 9, 12)

const task = (over: Partial<Task>): Task => ({
  id: over.title ?? 'x',
  title: 'x',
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
    task({ title: 'done', status: 'completed', closedAt: '2026-12-08T00:00:00Z' }),
    task({ title: 'skipped', status: 'wontDo', closedAt: '2026-12-08T00:00:00Z' }),
    task({ title: 'binned', deletedAt: '2026-12-08T00:00:00Z' }),
  ]
  const titles = (v: Parameters<typeof filterForView>[1]) =>
    filterForView(tasks, v, { today: TODAY }).map((t) => t.title)

  it('splits views correctly', () => {
    expect(titles({ kind: 'smart', view: 'inbox' })).toEqual(['inbox', 'next', 'far'])
    expect(titles({ kind: 'smart', view: 'today' })).toEqual(['listed'])
    expect(titles({ kind: 'smart', view: 'week' })).toEqual(['listed', 'next'])
    expect(titles({ kind: 'smart', view: 'completed' })).toEqual(['done'])
    expect(titles({ kind: 'smart', view: 'wontDo' })).toEqual(['skipped'])
    expect(titles({ kind: 'smart', view: 'trash' })).toEqual(['binned'])
    expect(titles({ kind: 'list', listId: 'L1' })).toEqual(['listed'])
  })

  it('filters open tasks by tag', () => {
    const tagged = [task({ title: 'a', tags: ['work'] }), task({ title: 'b', tags: ['work'], status: 'completed' })]
    expect(filterForView(tagged, { kind: 'tag', tag: 'work' }, { today: TODAY }).map((t) => t.title)).toEqual(['a'])
  })
})

describe('completionPatch', () => {
  it('rolls a recurring task forward instead of completing it', () => {
    const patch = completionPatch(task({ dueDate: '2026-12-09', rrule: 'FREQ=DAILY' }), TODAY)
    expect(patch.dueDate).toBe('2026-12-10')
    expect(patch.status).toBeUndefined()
  })

  it('completes and un-completes a normal task', () => {
    expect(completionPatch(task({}), TODAY).status).toBe('completed')
    expect(completionPatch(task({ status: 'completed' }), TODAY)).toMatchObject({ status: 'open', closedAt: null })
    expect(completionPatch(task({ status: 'wontDo' }), TODAY).status).toBe('open')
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
    expect(patch?.status).toBeUndefined()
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

describe('wontDoPatch', () => {
  it("closes a normal task as won't do, but skips a recurring one", () => {
    expect(wontDoPatch(task({}), TODAY)).toMatchObject({ status: 'wontDo' })
    const recurring = wontDoPatch(task({ dueDate: '2026-12-09', rrule: 'FREQ=DAILY' }), TODAY)
    expect(recurring).toMatchObject({ dueDate: '2026-12-10' })
    expect(recurring.status).toBeUndefined()
  })
})

describe('expiredTrash', () => {
  it('returns tasks trashed more than 30 days ago', () => {
    const tasks = [
      task({ title: 'old', deletedAt: '2026-11-01T00:00:00Z' }),
      task({ title: 'recent', deletedAt: '2026-12-01T00:00:00Z' }),
      task({ title: 'live' }),
    ]
    expect(expiredTrash(tasks, TODAY)).toEqual(['old'])
  })
})

describe('taskSchema legacy docs', () => {
  it('derives status and closedAt from isCompleted/completedAt', () => {
    const t = taskSchema.parse({
      id: 'a',
      title: 'a',
      isCompleted: true,
      completedAt: '2026-12-01T00:00:00Z',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    })
    expect(t).toMatchObject({ status: 'completed', closedAt: '2026-12-01T00:00:00Z', pinned: false, deletedAt: null })
    expect(t).not.toHaveProperty('isCompleted')
  })
})

describe('completedInView', () => {
  it('returns completed tasks in the view scope, none for closed views', () => {
    const done = task({ title: 'done', listId: 'L', status: 'completed', closedAt: '2026-12-01T00:00:00Z' })
    const open = task({ title: 'open', listId: 'L' })
    const other = task({ title: 'other', listId: 'M', status: 'completed' })
    expect(completedInView([done, open, other], { kind: 'list', listId: 'L' }, { today: TODAY }).map((t) => t.id)).toEqual(['done'])
    expect(completedInView([done], { kind: 'smart', view: 'completed' }, { today: TODAY })).toEqual([])
  })
})

describe('hidden lists', () => {
  it('keeps "do not show" lists out of Today but not out of the list itself', () => {
    const t = task({ title: 'h', listId: 'H', dueDate: '2026-12-09' })
    const hiddenLists = new Set(['H'])
    expect(filterForView([t], { kind: 'smart', view: 'today' }, { today: TODAY, hiddenLists })).toEqual([])
    expect(filterForView([t], { kind: 'list', listId: 'H' }, { today: TODAY, hiddenLists })).toHaveLength(1)
  })
})

describe('convert to note', () => {
  it('allows open top-level tasks without live subtasks', () => {
    expect(canConvert(task({}), false)).toBe(true)
    expect(canConvert(task({}), true)).toBe(false)
    expect(canConvert(task({ parentId: 'p' }), false)).toBe(false)
    expect(canConvert(task({ status: 'completed' }), false)).toBe(false)
    expect(canConvert(task({ deletedAt: '2026-12-01T00:00:00Z' }), false)).toBe(false)
  })
  it('a note can always go back to a task', () => {
    expect(canConvert(task({ kind: 'note' }), true)).toBe(true)
  })
  it('drops date and repeat when becoming a note, keeps nothing extra going back', () => {
    const now = new Date('2026-12-10T00:00:00Z')
    expect(convertPatch(task({ dueDate: '2026-12-10', rrule: 'FREQ=DAILY' }), now)).toEqual({
      kind: 'note',
      dueDate: null,
      rrule: null,
      updatedAt: now.toISOString(),
    })
    expect(convertPatch(task({ kind: 'note' }), now)).toEqual({ kind: 'task', updatedAt: now.toISOString() })
  })
  it('old docs without kind parse as tasks', () => {
    const raw: Record<string, unknown> = { ...task({}) }
    delete raw.kind
    expect(taskSchema.parse(raw).kind).toBe('task')
  })
})
