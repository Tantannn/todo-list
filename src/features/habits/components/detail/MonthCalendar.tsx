import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { dayStatus, fromDayKey, WEEKDAY_SHORT } from '../../habitLogic'
import { monthGrid, monthOf, shiftMonth } from '../../habitStats'
import type { Habit } from '../../types'

type Props = {
  readonly habit: Habit
  readonly month: string
  readonly todayKey: string
  readonly onMonthChange: (month: string) => void
  readonly onToggle: (dayKey: string) => void
}

const NAV = 'flex size-9 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg'
const HATCH = 'bg-[repeating-linear-gradient(45deg,var(--border)_0_2px,transparent_2px_5px)]'

/** Sunday-first month of check-ins; past and today's cells toggle a check-in. */
export const MonthCalendar = ({ habit, month, todayKey, onMonthChange, onToggle }: Props) => {
  const done = new Set(habit.checkIns)
  const title = fromDayKey(`${month}-01`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

  return (
    <section className="rounded-xl bg-surface-2 p-3" aria-label={`Check-ins, ${title}`}>
      <header className="mb-2 flex items-center">
        <button type="button" aria-label="Previous month" onClick={() => onMonthChange(shiftMonth(month, -1))} className={NAV}>
          <ChevronLeft className="size-4" aria-hidden />
        </button>
        <h3 className="flex-1 text-center text-sm font-semibold">{title}</h3>
        <button type="button" aria-label="Next month" onClick={() => onMonthChange(shiftMonth(month, 1))} className={NAV}>
          <ChevronRight className="size-4" aria-hidden />
        </button>
      </header>
      <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
        {WEEKDAY_SHORT.map((d) => (
          <span key={d} className="pb-1 text-muted" aria-hidden>
            {d}
          </span>
        ))}
        {monthGrid(month).map((key) => {
          const status = dayStatus(habit, key, todayKey, done)
          const checked = status === 'done'
          const future = key > todayKey
          const outside = monthOf(key) !== month
          const partial = habit.goal.kind === 'amount' && !checked ? (habit.amounts[key] ?? 0) : 0
          const dot = checked ? 'bg-accent text-white' : status === 'due' ? 'bg-bg' : HATCH
          return (
            <button
              key={key}
              type="button"
              disabled={future || habit.archived}
              aria-pressed={checked}
              aria-label={fromDayKey(key).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
              onClick={() => onToggle(key)}
              className={`flex flex-col items-center gap-0.5 rounded-lg py-1 enabled:hover:bg-bg/50 ${outside || future ? 'opacity-40' : ''}`}
            >
              <span aria-hidden className={key === todayKey ? 'font-semibold text-accent' : ''}>
                {fromDayKey(key).getDate()}
              </span>
              <span
                aria-hidden
                className={`flex size-6 items-center justify-center rounded-full ${dot}`}
                style={checked && habit.color ? { backgroundColor: habit.color } : undefined}
              >
                {checked && <Check className="size-3.5" />}
                {partial > 0 && <span className="text-[10px] text-muted">{partial}</span>}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
