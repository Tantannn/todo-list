import { useEffect } from 'react'
import { syncHabitReminders, syncTaskReminders } from './notifier'
import {
  planHabitReminders,
  planTaskReminders,
  type PlannedReminder,
  type RemindableHabit,
  type RemindableTask,
} from './reminderLogic'

/** Re-syncs only when the plan's content changes; plan itself is a new array every render. */
const usePlanSync = (plan: readonly PlannedReminder[] | null, sync: (plan: readonly PlannedReminder[]) => Promise<void>) => {
  const planKey = plan ? JSON.stringify(plan) : null
  useEffect(() => {
    if (!plan) return
    sync(plan).catch((err) => console.error('[reminders] sync failed', err))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planKey])
}

/**
 * Derives task notifications from the live task list instead of hooking each write, so
 * completes, deletes, recurrence roll-forwards and edits from other devices are all covered.
 */
export const useTaskReminderSync = (tasks: readonly RemindableTask[] | undefined) =>
  usePlanSync(tasks ? planTaskReminders(tasks, new Date()) : null, syncTaskReminders)

/** Same idea for habits: a check-in removes that day from `days`, which cancels its notification. */
export const useHabitReminderSync = (habits: readonly RemindableHabit[] | undefined) =>
  usePlanSync(habits ? planHabitReminders(habits, new Date()) : null, syncHabitReminders)
