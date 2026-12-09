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
/** Task notification ids live in [TASK_ID_MIN, 2^31): Android needs 32-bit int ids. */
export const TASK_ID_MIN = 1000
// Android caps pending alarms (~500 per app); the nearest ones are what matter.
export const MAX_TASK_REMINDERS = 64

/** Stable FNV-1a hash of the Firestore id, mapped into the task id range. */
export const notificationIdFor = (taskId: string): number => {
  let h = 0x811c9dc5
  for (let i = 0; i < taskId.length; i++) {
    h ^= taskId.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return TASK_ID_MIN + ((h >>> 0) % (0x7fffffff - TASK_ID_MIN))
}

export const isTaskReminderId = (id: number): boolean => id >= TASK_ID_MIN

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
