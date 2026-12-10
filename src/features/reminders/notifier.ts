import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { DAILY_REMINDER_ID, isHabitReminderId, isTaskReminderId, parseTime, type PlannedReminder } from './reminderLogic'

// Local notifications only exist in the native app; on the web every call is a no-op.
export const remindersSupported = (): boolean => Capacitor.isNativePlatform()

export type PermissionResult = 'granted' | 'denied' | 'unsupported'

export const ensurePermission = async (): Promise<PermissionResult> => {
  if (!remindersSupported()) return 'unsupported'
  const current = await LocalNotifications.checkPermissions()
  if (current.display === 'granted') return 'granted'
  const asked = await LocalNotifications.requestPermissions()
  return asked.display === 'granted' ? 'granted' : 'denied'
}

const hasPermission = async () => (await LocalNotifications.checkPermissions()).display === 'granted'

export const scheduleDailyReminder = async (time: string): Promise<void> => {
  const parsed = parseTime(time)
  if (!remindersSupported() || !parsed) return
  await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] })
  await LocalNotifications.schedule({
    notifications: [
      {
        id: DAILY_REMINDER_ID,
        title: 'Daily Check-in',
        body: 'Review your tasks and gym session for today.',
        // `on` repeats every day at this local time.
        schedule: { on: parsed, allowWhileIdle: true },
      },
    ],
  })
}

export const cancelDailyReminder = async (): Promise<void> => {
  if (!remindersSupported()) return
  await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] })
}

/** Reconciles the pending notifications in one id block with the plan: cancel stale ones, (re)schedule the rest. */
const reconcile = async (plan: readonly PlannedReminder[], owns: (id: number) => boolean): Promise<void> => {
  if (!remindersSupported() || !(await hasPermission())) return
  const wanted = new Set(plan.map((r) => r.id))
  const { notifications: pending } = await LocalNotifications.getPending()
  const stale = pending.filter((p) => owns(p.id) && !wanted.has(p.id))
  if (stale.length) await LocalNotifications.cancel({ notifications: stale.map((p) => ({ id: p.id })) })
  if (!plan.length) return
  // Scheduling an existing id replaces it, so edited times just overwrite.
  await LocalNotifications.schedule({
    notifications: plan.map((r) => ({
      id: r.id,
      title: r.title,
      body: r.body,
      schedule: { at: r.at, allowWhileIdle: true },
    })),
  })
}

export const syncTaskReminders = (plan: readonly PlannedReminder[]) => reconcile(plan, isTaskReminderId)
export const syncHabitReminders = (plan: readonly PlannedReminder[]) => reconcile(plan, isHabitReminderId)
