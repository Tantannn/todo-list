import { z } from 'zod'

// Notifications are scheduled per device, so settings stay on the device (not Firestore).
const KEY = 'reminderSettings'

const settingsSchema = z.object({
  dailyEnabled: z.boolean(),
  dailyTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
})
export type ReminderSettings = z.infer<typeof settingsSchema>

export const DEFAULT_SETTINGS: ReminderSettings = { dailyEnabled: false, dailyTime: '08:00' }

export const loadSettings = (): ReminderSettings => {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed = raw ? settingsSchema.safeParse(JSON.parse(raw)) : null
    return parsed?.success ? parsed.data : DEFAULT_SETTINGS
  } catch {
    return DEFAULT_SETTINGS
  }
}

export const saveSettings = (s: ReminderSettings): void => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* non-critical: the scheduled notification itself persists natively */
  }
}
