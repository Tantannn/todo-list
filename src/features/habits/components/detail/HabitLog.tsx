import { useUid } from '@/features/auth'
import { fromDayKey } from '../../habitLogic'
import { setCheckInNote } from '../../habitRepo'
import { monthNotes } from '../../habitStats'
import type { Habit } from '../../types'

type Props = {
  readonly habit: Habit
  readonly month: string
  /** Day picked in the week strip; a note can be written for it once it is checked in. */
  readonly dayKey: string
}

const shortDay = (key: string) => fromDayKey(key).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

export const HabitLog = ({ habit, month, dayKey }: Props) => {
  const uid = useUid()
  const entries = monthNotes(habit, month)
  const monthName = fromDayKey(`${month}-01`).toLocaleDateString(undefined, { month: 'long' })
  const canWrite = habit.checkIns.includes(dayKey) && !habit.archived

  return (
    <section className="flex flex-col gap-3 rounded-xl bg-surface-2 p-3">
      <h3 className="text-sm font-semibold">Habit log in {monthName}</h3>
      {canWrite && (
        <label className="flex flex-col gap-1 text-xs text-muted">
          Note for {shortDay(dayKey)}
          <textarea
            // Remount per habit/day so the draft resets to that day's saved note.
            key={`${habit.id}:${dayKey}`}
            defaultValue={habit.notes[dayKey] ?? ''}
            onBlur={(e) => {
              if (e.target.value.trim() !== (habit.notes[dayKey] ?? '')) setCheckInNote(uid, habit.id, dayKey, e.target.value)
            }}
            maxLength={500}
            rows={2}
            placeholder="How did it go?"
            className="resize-none rounded-lg border border-line bg-bg p-2 text-sm text-fg outline-none focus:border-accent"
          />
        </label>
      )}
      {entries.length === 0 ? (
        <p className="text-xs text-muted">No check-in notes this month yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {entries.map(({ dayKey: key, text }) => (
            <li key={key} className="text-sm">
              <p className="text-xs text-muted">{shortDay(key)}</p>
              <p className="whitespace-pre-wrap">{text}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
