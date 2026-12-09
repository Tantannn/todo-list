import { describe, expect, it } from 'vitest'
import {
  DAILY_REMINDER_ID,
  MAX_TASK_REMINDERS,
  notificationIdFor,
  parseTime,
  planTaskReminders,
  TASK_ID_MIN,
  type RemindableTask,
} from '../reminderLogic'

const now = new Date('2026-12-09T10:00:00Z')
const task = (over: Partial<RemindableTask>): RemindableTask => ({
  id: 'a',
  title: 'Task',
  dueDate: '2026-12-09T12:00:00Z',
  isCompleted: false,
  ...over,
})

describe('notificationIdFor', () => {
  it('is stable and stays in the 32-bit task range', () => {
    const id = notificationIdFor('abc123')
    expect(notificationIdFor('abc123')).toBe(id)
    expect(id).toBeGreaterThanOrEqual(TASK_ID_MIN)
    expect(id).toBeLessThan(2 ** 31)
    expect(id).not.toBe(DAILY_REMINDER_ID)
  })
})

describe('planTaskReminders', () => {
  it('schedules only open, timed, future tasks', () => {
    const plan = planTaskReminders(
      [
        task({ id: 'ok' }),
        task({ id: 'done', isCompleted: true }),
        task({ id: 'allDay', dueDate: '2026-12-10' }),
        task({ id: 'past', dueDate: '2026-12-09T09:00:00Z' }),
        task({ id: 'none', dueDate: null }),
      ],
      now,
    )
    expect(plan.map((r) => r.id)).toEqual([notificationIdFor('ok')])
  })

  it('keeps the nearest ones when over the cap', () => {
    const tasks = Array.from({ length: MAX_TASK_REMINDERS + 5 }, (_, i) =>
      task({ id: `t${i}`, dueDate: new Date(now.getTime() + (i + 1) * 60_000).toISOString() }),
    ).reverse()
    const plan = planTaskReminders(tasks, now)
    expect(plan).toHaveLength(MAX_TASK_REMINDERS)
    expect(plan[0].id).toBe(notificationIdFor('t0'))
  })
})

describe('parseTime', () => {
  it('parses HH:MM and rejects junk', () => {
    expect(parseTime('08:05')).toEqual({ hour: 8, minute: 5 })
    expect(parseTime('24:00')).toBeNull()
    expect(parseTime('8:00')).toBeNull()
  })
})
