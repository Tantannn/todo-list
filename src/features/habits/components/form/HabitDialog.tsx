import { X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useUid } from '@/features/auth'
import { SECTION_LABELS } from '../../habitLogic'
import { createHabit, updateHabit } from '../../habitRepo'
import { HABIT_COLORS, HABIT_SECTIONS, habitSettingsSchema, MAX_GOAL_DAYS, type Habit, type HabitSettings } from '../../types'
import { HabitIcon } from '../HabitIcon'
import { ColorPicker } from './ColorPicker'
import { FIELD } from './fieldStyles'
import { FrequencyField } from './FrequencyField'
import { GoalField } from './GoalField'
import { IconPicker } from './IconPicker'
import { ReminderField } from './ReminderField'

type Props = {
  /** null = Create Habit. */
  readonly habit: Habit | null
  readonly todayKey: string
  readonly onClose: () => void
}

const GOAL_DAY_PRESETS = [7, 21, 30, 66, 100, 365] as const

const defaults = (habit: Habit | null, todayKey: string): HabitSettings => ({
  name: habit?.name ?? '',
  icon: habit?.icon ?? null,
  color: habit ? habit.color : HABIT_COLORS[0],
  frequency: habit?.frequency ?? { kind: 'daily' },
  goal: habit?.goal ?? { kind: 'all' },
  startDate: habit?.startDate ?? todayKey,
  goalDays: habit?.goalDays ?? null,
  section: habit?.section ?? 'others',
  reminders: habit?.reminders ?? [],
  autoLog: habit?.autoLog ?? false,
})

const Row = ({ label, children }: { readonly label: string; readonly children: ReactNode }) => (
  <div className="grid grid-cols-[6.5rem_1fr] items-start gap-3">
    <span className="pt-2 text-sm text-muted">{label}</span>
    {children}
  </div>
)

/** TickTick "Create Habit" / edit: native modal dialog (focus trap, Escape, focus return). */
export const HabitDialog = ({ habit, todayKey, onClose }: Props) => {
  const uid = useUid()
  const ref = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState(() => defaults(habit, todayKey))
  // Inline, not a portal popover: a modal dialog makes everything outside it inert.
  const [picking, setPicking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = (patch: Partial<HabitSettings>) => setDraft((d) => ({ ...d, ...patch }))

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const parsed = habitSettingsSchema.safeParse(draft)
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      setError(`${issue.path.join(' ') || 'Habit'}: ${issue.message}`)
      return
    }
    if (habit) updateHabit(uid, habit.id, parsed.data)
    else createHabit(uid, parsed.data)
    onClose()
  }

  const goalDayOptions = draft.goalDays && !GOAL_DAY_PRESETS.some((d) => d === draft.goalDays) ? [...GOAL_DAY_PRESETS, draft.goalDays] : GOAL_DAY_PRESETS

  return (
    <dialog
      ref={ref}
      aria-labelledby="habit-dialog-title"
      // Escape -> 'cancel'. Not onClose: the effect cleanup's close() (StrictMode re-run) would fire it.
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto max-h-[calc(100%-2rem)] w-[min(30rem,calc(100%-2rem))] rounded-xl border border-line bg-surface p-0 text-fg shadow-2xl backdrop:bg-black/50"
    >
      <form onSubmit={submit} className="space-y-3 p-5">
        <div className="flex items-center">
          <h2 id="habit-dialog-title" className="flex-1 font-semibold">
            {habit ? 'Edit Habit' : 'Create Habit'}
          </h2>
          <button type="button" aria-label="Close" onClick={onClose} className="flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-2">
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Choose icon and color"
            aria-expanded={picking}
            onClick={() => setPicking(!picking)}
            className="rounded-full outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
          >
            <HabitIcon habit={{ ...draft, name: draft.name || '?' }} size="lg" />
          </button>
          <input
            autoFocus
            value={draft.name}
            onChange={(e) => set({ name: e.target.value })}
            placeholder="Daily check-in"
            aria-label="Habit name"
            maxLength={80}
            className={FIELD}
          />
        </div>
        {picking && (
          <div className="space-y-1 rounded-lg bg-bg p-2">
            <IconPicker value={draft.icon} onChange={(icon) => set({ icon })} />
            <ColorPicker value={draft.color} onChange={(color) => set({ color })} />
          </div>
        )}

        <Row label="Frequency">
          <FrequencyField value={draft.frequency} onChange={(frequency) => set({ frequency })} />
        </Row>
        <Row label="Goal">
          <GoalField value={draft.goal} onChange={(goal) => set({ goal })} />
        </Row>
        <Row label="Start date">
          <input type="date" aria-label="Start date" required value={draft.startDate} onChange={(e) => set({ startDate: e.target.value })} className={FIELD} />
        </Row>
        <Row label="Goal days">
          <select
            aria-label="Goal days"
            value={draft.goalDays ?? ''}
            onChange={(e) => set({ goalDays: e.target.value ? Math.min(Number(e.target.value), MAX_GOAL_DAYS) : null })}
            className={FIELD}
          >
            <option value="">Forever</option>
            {goalDayOptions.map((d) => (
              <option key={d} value={d}>
                {d} days
              </option>
            ))}
          </select>
        </Row>
        <Row label="Section">
          <select aria-label="Section" value={draft.section} onChange={(e) => set({ section: e.target.value as HabitSettings['section'] })} className={FIELD}>
            {HABIT_SECTIONS.map((s) => (
              <option key={s} value={s}>
                {SECTION_LABELS[s]}
              </option>
            ))}
          </select>
        </Row>
        <Row label="Reminder">
          <ReminderField value={draft.reminders} onChange={(reminders) => set({ reminders })} />
        </Row>

        <label className="flex items-center gap-2 border-t border-line pt-3 text-sm">
          <input type="checkbox" checked={draft.autoLog} onChange={(e) => set({ autoLog: e.target.checked })} className="size-4 accent-accent" />
          Auto pop-up of habit log
        </label>

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="h-9 rounded-md border border-line px-4 text-sm hover:bg-surface-2">
            Cancel
          </button>
          <button type="submit" disabled={!draft.name.trim()} className="h-9 rounded-md bg-accent px-6 text-sm font-medium text-white disabled:opacity-50">
            Save
          </button>
        </div>
      </form>
    </dialog>
  )
}
