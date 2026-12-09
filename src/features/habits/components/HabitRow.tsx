import { Archive, ArchiveRestore, Check, Flame, Pencil, Trophy } from 'lucide-react'
import { useState } from 'react'
import { useUid } from '@/features/auth'
import { setCheckIn, updateHabit } from '../habitRepo'
import { bestStreak, currentStreak, describeFrequency, fromDayKey, isDueOn, lastNDays } from '../habitLogic'
import type { Habit } from '../types'

type Props = {
  readonly habit: Habit
  readonly todayKey: string
}

const dayLabel = (key: string) =>
  fromDayKey(key).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })

const ICON_BUTTON = 'flex size-11 items-center justify-center rounded-lg text-muted hover:bg-surface-2'

export const HabitRow = ({ habit, todayKey }: Props) => {
  const uid = useUid()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(habit.name)

  const done = new Set(habit.checkIns)
  const color = habit.color ?? undefined
  const checkedToday = done.has(todayKey)
  const toggle = (key: string) => setCheckIn(uid, habit.id, key, !done.has(key))

  const commitRename = () => {
    const trimmed = draft.trim()
    if (trimmed && trimmed !== habit.name) updateHabit(uid, habit.id, { name: trimmed })
    setEditing(false)
  }

  const toggleArchived = () => {
    if (!habit.archived && !confirm(`Archive "${habit.name}"?`)) return
    updateHabit(uid, habit.id, { archived: !habit.archived })
  }

  return (
    <li className={`flex flex-col gap-2 rounded-xl bg-surface p-3 ${habit.archived ? 'opacity-60' : ''}`}>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-pressed={checkedToday}
          aria-label={`Done today: ${habit.name}`}
          onClick={() => toggle(todayKey)}
          disabled={habit.archived}
          className={`flex size-11 shrink-0 items-center justify-center rounded-full border-2 ${checkedToday ? 'text-bg' : 'border-line text-transparent'}`}
          style={checkedToday ? { backgroundColor: color, borderColor: color } : undefined}
        >
          <Check className="size-5" aria-hidden />
        </button>
        {editing ? (
          <input
            autoFocus
            value={draft}
            aria-label="Habit name"
            maxLength={80}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitRename()
              if (e.key === 'Escape') {
                setDraft(habit.name)
                setEditing(false)
              }
            }}
            className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 outline-none focus:border-accent"
          />
        ) : (
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{habit.name}</p>
            <p className="text-xs text-muted">{describeFrequency(habit.frequency)}</p>
          </div>
        )}
        <button
          type="button"
          aria-label={`Rename ${habit.name}`}
          onClick={() => {
            setDraft(habit.name)
            setEditing(true)
          }}
          className={ICON_BUTTON}
        >
          <Pencil className="size-4" aria-hidden />
        </button>
        <button
          type="button"
          aria-label={`${habit.archived ? 'Unarchive' : 'Archive'} ${habit.name}`}
          onClick={toggleArchived}
          className={ICON_BUTTON}
        >
          {habit.archived ? (
            <ArchiveRestore className="size-4" aria-hidden />
          ) : (
            <Archive className="size-4" aria-hidden />
          )}
        </button>
      </div>

      <div className="flex items-center gap-3">
        <ol className="flex flex-1 gap-1" aria-label="Last 7 days">
          {lastNDays(todayKey, 7).map((key) => {
            const checked = done.has(key)
            const due = isDueOn(habit.frequency, key)
            const date = fromDayKey(key)
            return (
              <li key={key} className="flex-1">
                <button
                  type="button"
                  aria-pressed={checked}
                  aria-label={`${dayLabel(key)}${due ? '' : ' (not scheduled)'}`}
                  onClick={() => toggle(key)}
                  disabled={habit.archived}
                  className={`flex h-11 w-full flex-col items-center justify-center rounded-lg text-xs leading-tight ${checked ? 'text-bg' : due ? 'bg-surface-2' : 'text-muted'} ${key === todayKey ? 'font-semibold' : ''}`}
                  style={checked ? { backgroundColor: color } : undefined}
                >
                  <span aria-hidden>{date.toLocaleDateString(undefined, { weekday: 'narrow' })}</span>
                  <span aria-hidden>{date.getDate()}</span>
                </button>
              </li>
            )
          })}
        </ol>
        <dl className="flex shrink-0 gap-3 text-sm">
          <div className="flex items-center gap-1">
            <dt>
              <Flame className="size-4 text-accent" aria-hidden />
              <span className="sr-only">Current streak</span>
            </dt>
            <dd>{currentStreak(habit, todayKey)}</dd>
          </div>
          <div className="flex items-center gap-1">
            <dt>
              <Trophy className="size-4 text-muted" aria-hidden />
              <span className="sr-only">Best streak</span>
            </dt>
            <dd>{bestStreak(habit, todayKey)}</dd>
          </div>
        </dl>
      </div>
    </li>
  )
}
