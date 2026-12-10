import { isDateOnly } from '@/core/dates'

/** The minimal task shape reminders need; keeps this module independent of the tasks feature. */
export type RemindableTask = {
  readonly id: string
  readonly title: string
  readonly dueDate: string | null
  /** Open and not trashed. */
  readonly isActive: boolean
}

export type PlannedReminder = {
  readonly id: number
  readonly title: string
  readonly body: string
  readonly at: Date
}

export const DAILY_REMINDER_ID = 1
// Android needs 32-bit int ids. Each kind owns a block, so one kind's sync never cancels another's.
/** Task notification ids live in [TASK_ID_MIN, HABIT_ID_MIN). */
export const TASK_ID_MIN = 1000
/** Habit notification ids live in [HABIT_ID_MIN, 2^31). */
export const HABIT_ID_MIN = 2 ** 30
const ID_MAX = 0x7fffffff
// Android caps pending alarms (~500 per app); the nearest ones are what matter.
export const MAX_TASK_REMINDERS = 64

/** Stable FNV-1a hash, unsigned 32-bit. */
export const hashString = (text: string): number => {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** Stable id for a task's notification, inside the task block. */
export const notificationIdFor = (taskId: string): number =>
  TASK_ID_MIN + (hashString(taskId) % (HABIT_ID_MIN - TASK_ID_MIN))

export const isTaskReminderId = (id: number): boolean => id >= TASK_ID_MIN && id < HABIT_ID_MIN

/** Stable id for one habit reminder (habit + day + time), inside the habit block. */
export const habitNotificationId = (habitId: string, dayKey: string, time: string): number =>
  HABIT_ID_MIN + (hashString(`${habitId}|${dayKey}|${time}`) % (ID_MAX - HABIT_ID_MIN))

export const isHabitReminderId = (id: number): boolean => id >= HABIT_ID_MIN

/** Timed, open, future tasks -> notifications. All-day tasks have no time to fire at. */
export const planTaskReminders = (tasks: readonly RemindableTask[], now: Date): PlannedReminder[] =>
  tasks
    .flatMap((t) => {
      if (!t.isActive || !t.dueDate || isDateOnly(t.dueDate)) return []
      const at = new Date(t.dueDate)
      if (at.getTime() <= now.getTime()) return []
      return [{ id: notificationIdFor(t.id), title: 'Task due', body: t.title, at }]
    })
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_TASK_REMINDERS)

/** 'HH:MM' -> { hour, minute }, or null when malformed. */
export const parseTime = (hhmm: string): { hour: number; minute: number } | null => {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm)
  return m ? { hour: Number(m[1]), minute: Number(m[2]) } : null
}

/** The minimal habit shape reminders need; the habits feature decides which days are still open. */
export type RemindableHabit = {
  readonly id: string
  readonly name: string
  /** Local 'HH:MM' times. */
  readonly times: readonly string[]
  /** Upcoming day keys the habit is still expected on. */
  readonly days: readonly string[]
}

export const MAX_HABIT_REMINDERS = 64

/** One notification per habit, open day and time, future only, nearest first. */
export const planHabitReminders = (habits: readonly RemindableHabit[], now: Date): PlannedReminder[] =>
  habits
    .flatMap((h) =>
      h.days.flatMap((day) =>
        h.times.flatMap((time) => {
          const at = new Date(`${day}T${time}`)
          if (at.getTime() <= now.getTime()) return []
          return [{ id: habitNotificationId(h.id, day, time), title: 'Habit check-in', body: h.name, at }]
        }),
      ),
    )
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_HABIT_REMINDERS)
