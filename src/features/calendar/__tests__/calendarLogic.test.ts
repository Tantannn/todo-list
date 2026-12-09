import { describe, expect, it } from 'vitest'
import type { Task } from '@/features/tasks'
import { currentMonth, dropDueDate, monthKeySchema, monthOfRange, tasksToEvents } from '../calendarLogic'

// Cast: Task is owned by the tasks module and gains fields; only these matter here.
const task = (over: Partial<Task>): Task =>
  ({
    id: 'x',
    title: 'T',
    notes: '',
    listId: null,
    sectionId: null,
    dueDate: null,
    priority: 'none',
    status: 'open',
    closedAt: null,
    pinned: false,
    deletedAt: null,
    rrule: null,
    subtasks: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...over,
  }) as Task

describe('monthKeySchema', () => {
  it('accepts YYYY-MM and rejects others', () => {
    expect(monthKeySchema.safeParse('2026-12').success).toBe(true)
    expect(monthKeySchema.safeParse('2026-13').success).toBe(false)
    expect(monthKeySchema.safeParse('2026-1').success).toBe(false)
  })
})

describe('months', () => {
  it('formats the current month', () => expect(currentMonth(new Date(2026, 0, 5))).toBe('2026-01'))
  it('uses the center of a padded month grid', () => {
    // Dec 2026 month view: Mon Nov 30 .. Mon Jan 11 (exclusive)
    expect(monthOfRange(new Date(2026, 10, 30), new Date(2027, 0, 11))).toBe('2026-12')
  })
  it('handles a week spanning years', () => {
    expect(monthOfRange(new Date(2026, 11, 28), new Date(2027, 0, 4))).toBe('2026-12')
  })
})

describe('tasksToEvents', () => {
  it('skips undated tasks and maps all-day vs timed', () => {
    const events = tasksToEvents([
      task({ id: 'a' }),
      task({ id: 'b', dueDate: '2026-12-09', priority: 'high' }),
      task({ id: 'c', dueDate: '2026-12-09T10:00:00.000Z', status: 'completed' }),
    ])
    expect(events.map((e) => [e.id, e.allDay])).toEqual([
      ['b', true],
      ['c', false],
    ])
    expect(events[0].classNames).toEqual(['cal-prio-high'])
    expect(events[1].classNames).toEqual(['cal-prio-none', 'cal-done'])
  })
})

describe('dropDueDate', () => {
  it('uses a local day key for all-day drops', () =>
    expect(dropDueDate(new Date(2026, 11, 9, 0, 0), true)).toBe('2026-12-09'))
  it('uses full ISO for timed drops', () => {
    const d = new Date(2026, 11, 9, 14, 30)
    expect(dropDueDate(d, false)).toBe(d.toISOString())
  })
  it('makes completed tasks non-editable', () => {
    const [done, open] = tasksToEvents([
      task({ id: 'a', dueDate: '2026-12-09', status: 'completed' }),
      task({ id: 'b', dueDate: '2026-12-09' }),
    ])
    expect([done.editable, open.editable]).toEqual([false, true])
  })
})
