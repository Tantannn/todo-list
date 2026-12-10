import { Menu } from 'lucide-react'
import { useState } from 'react'
import {
  cancelDailyReminder,
  ensurePermission,
  remindersSupported,
  scheduleDailyReminder,
} from '../notifier'
import { loadSettings, saveSettings, type ReminderSettings } from '../reminderSettings'

type Props = { readonly onMenu: () => void }

export const SettingsPage = ({ onMenu }: Props) => {
  const supported = remindersSupported()
  const [settings, setSettings] = useState<ReminderSettings>(loadSettings)
  const [message, setMessage] = useState<string | null>(null)

  const apply = async (next: ReminderSettings) => {
    setMessage(null)
    if (next.dailyEnabled && (await ensurePermission()) !== 'granted') {
      setMessage('Notifications are blocked. Allow them in Android Settings → Apps → Todo → Notifications.')
      next = { ...next, dailyEnabled: false }
    }
    setSettings(next)
    saveSettings(next)
    try {
      if (next.dailyEnabled) await scheduleDailyReminder(next.dailyTime)
      else await cancelDailyReminder()
    } catch (err) {
      console.error('[reminders] schedule failed', err)
      setMessage('Could not schedule the reminder. Try again.')
    }
  }

  return (
    <section className="pt-safe flex min-w-0 flex-1 flex-col">
      <header className="flex items-center gap-1 px-2 py-2">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Toggle sidebar"
          className="flex size-11 lg:hidden items-center justify-center rounded-lg hover:bg-surface-2"
        >
          <Menu className="size-5" aria-hidden />
        </button>
        <h1 className="flex-1 text-xl font-semibold">Settings</h1>
      </header>

      <div className="flex max-w-xl flex-col gap-4 p-4">
        <h2 className="text-sm font-semibold tracking-wide text-muted uppercase">Reminders</h2>
        {!supported && (
          <p className="rounded-lg bg-surface-2 p-3 text-sm text-muted">
            Phone reminders work in the Android app. In the browser these settings do nothing.
          </p>
        )}

        <label className="flex min-h-11 items-center justify-between gap-4">
          <span>
            <span className="block font-medium">Daily reminder</span>
            <span className="block text-sm text-muted">Check in on your tasks and gym session.</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={settings.dailyEnabled}
            disabled={!supported}
            onChange={(e) => void apply({ ...settings, dailyEnabled: e.target.checked })}
            className="size-5 accent-accent"
          />
        </label>

        <label className="flex min-h-11 items-center justify-between gap-4">
          <span className="font-medium">Time</span>
          <input
            type="time"
            value={settings.dailyTime}
            disabled={!supported || !settings.dailyEnabled}
            onChange={(e) => e.target.value && void apply({ ...settings, dailyTime: e.target.value })}
            className="h-11 rounded-lg border border-line bg-bg px-3"
          />
        </label>

        {message && (
          <p role="alert" className="text-sm text-danger">
            {message}
          </p>
        )}

        <p className="text-sm text-muted">
          Tasks with a due time also notify you at that time. Completing or deleting the task cancels it.
        </p>
      </div>
    </section>
  )
}
