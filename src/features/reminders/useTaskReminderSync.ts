import { useEffect } from 'react'
import { syncTaskReminders } from './notifier'
import { planTaskReminders, type RemindableTask } from './reminderLogic'

/**
 * Derives task notifications from the live task list instead of hooking each write, so
 * completes, deletes, recurrence roll-forwards and edits from other devices are all covered.
 */
export const useTaskReminderSync = (tasks: readonly RemindableTask[] | undefined) => {
  const plan = tasks ? planTaskReminders(tasks, new Date()) : null
  const planKey = plan ? JSON.stringify(plan) : null

  useEffect(() => {
    if (!plan) return
    syncTaskReminders(plan).catch((err) => console.error('[reminders] sync failed', err))
    // planKey captures plan's content; plan itself is a new array every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planKey])
}
