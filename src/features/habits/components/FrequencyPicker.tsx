import { WEEKDAY_SHORT, WEEKDAYS_MON_FIRST } from '../habitLogic'
import type { Frequency, Weekday } from '../types'

type Props = {
  readonly value: Frequency
  readonly onChange: (value: Frequency) => void
}

const ALL_DAYS: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6]

export const FrequencyPicker = ({ value, onChange }: Props) => {
  const selected: readonly Weekday[] = value.kind === 'daily' ? ALL_DAYS : value.days

  const toggle = (day: Weekday) => {
    const next = selected.includes(day) ? selected.filter((d) => d !== day) : [...selected, day]
    if (next.length === 0) return
    onChange(next.length === 7 ? { kind: 'daily' } : { kind: 'weekdays', days: next })
  }

  return (
    <fieldset className="flex flex-wrap gap-1">
      <legend className="sr-only">Repeat on</legend>
      {WEEKDAYS_MON_FIRST.map((d) => (
        <button
          key={d}
          type="button"
          aria-pressed={selected.includes(d)}
          onClick={() => toggle(d)}
          className={`h-11 min-w-11 rounded-lg px-2 text-sm ${selected.includes(d) ? 'bg-accent text-bg' : 'bg-surface-2 text-muted'}`}
        >
          {WEEKDAY_SHORT[d]}
        </button>
      ))}
    </fieldset>
  )
}
