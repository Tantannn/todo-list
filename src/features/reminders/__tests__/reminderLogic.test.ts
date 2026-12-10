import { describe, expect, it } from 'vitest'
import {
  DAILY_REMINDER_ID,
  habitNotificationId,
  HABIT_ID_MIN,
  isHabitReminderId,
  isTaskReminderId,
  MAX_HABIT_REMINDERS,
  MAX_TASK_REMINDERS,
  notificationIdFor,
  parseTime,
  planHabitReminders,
  planTaskReminders,
  TASK_ID_MIN,
  type RemindableTask,
} from '../reminderLogic'

const now = new Date('2026-12-09T10:00:00Z')
const task = (over: Partial<RemindableTask>): RemindableTask => ({
  id: 'a',
  title: 'Task',
  dueDate: '2026-12-09T12:00:00Z',
  isActive: true,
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
        task({ id: 'done', isActive: false }),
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

describe('id blocks', () => {
  it('keeps task and habit ids apart', () => {
    for (const id of ['a', 'abc123', 'zzzzzzzzzzzzzzzzzzzz']) {
      expect(isTaskReminderId(notificationIdFor(id))).toBe(true)
      expect(isHabitReminderId(notificationIdFor(id))).toBe(false)
      const habitId = habitNotificationId(id, '2026-12-10', '08:00')
      expect(habitId).toBeGreaterThanOrEqual(HABIT_ID_MIN)
      expect(habitId).toBeLessThanOrEqual(0x7fffffff)
      expect(isTaskReminderId(habitId)).toBe(false)
    }
  })
})

describe('planHabitReminders', () => {
  // Local times, so the test does not depend on the machine's zone.
  const localNow = new Date(2026, 11, 10, 9, 0)
  it('plans each open day x time in the future, nearest first', () => {
    const plan = planHabitReminders(
      [{ id: 'h', name: 'Read', times: ['08:00', '21:00'], days: ['2026-12-10', '2026-12-11'] }],
      localNow,
    )
    expect(plan.map((r) => [r.at.getDate(), r.at.getHours()])).toEqual([[10, 21], [11, 8], [11, 21]])
    expect(plan[0]).toMatchObject({ body: 'Read', id: habitNotificationId('h', '2026-12-10', '21:00') })
  })
  it('caps the plan', () => {
    const days = Array.from({ length: 30 }, (_, i) => `2027-01-${String(i + 1).padStart(2, '0')}`)
    const plan = planHabitReminders([{ id: 'h', name: 'x', times: ['08:00', '12:00', '20:00'], days }], localNow)
    expect(plan).toHaveLength(MAX_HABIT_REMINDERS)
  })
})
