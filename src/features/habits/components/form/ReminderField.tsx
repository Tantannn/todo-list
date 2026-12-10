import { Plus, X } from 'lucide-react'
import { ensurePermission, remindersSupported } from '@/features/reminders'
import { MAX_REMINDERS } from '../../types'
import { FIELD } from './fieldStyles'

type Props = {
  readonly value: readonly string[]
  readonly onChange: (times: string[]) => void
}

export const ReminderField = ({ value, onChange }: Props) => {
  const add = () => {
    onChange([...value, '08:00'])
    // Ask on the first reminder, from the click that wants it.
    if (value.length === 0) ensurePermission().catch((err) => console.error('[habits] permission failed', err))
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        {value.map((time, i) => (
          <span key={i} className="flex items-center gap-0.5">
            <input
              type="time"
              aria-label={`Reminder ${i + 1}`}
              value={time}
              onChange={(e) => onChange(value.map((t, j) => (j === i ? e.target.value : t)))}
              className={`${FIELD} w-28`}
            />
            <button
              type="button"
              aria-label={`Remove reminder ${i + 1}`}
              onClick={() => onChange(value.filter((_, j) => j !== i))}
              className="flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-2"
            >
              <X className="size-4" aria-hidden />
            </button>
          </span>
        ))}
        {value.length < MAX_REMINDERS && (
          <button
            type="button"
            aria-label="Add reminder"
            onClick={add}
            className="flex size-9 items-center justify-center rounded-md border border-line text-muted hover:bg-surface-2"
          >
            <Plus className="size-4" aria-hidden />
          </button>
        )}
      </div>
      {value.length > 0 && !remindersSupported() && <p className="text-xs text-muted">Reminders ring in the Android app.</p>}
    </div>
  )
}
