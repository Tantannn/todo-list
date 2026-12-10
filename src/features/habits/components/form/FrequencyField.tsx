import { WEEKDAY_SHORT, WEEKDAYS_MON_FIRST } from '../../habitLogic'
import { MAX_INTERVAL_DAYS, MAX_TIMES_PER_WEEK, type Frequency, type Weekday } from '../../types'
import { FIELD } from './fieldStyles'

type Props = {
  readonly value: Frequency
  readonly onChange: (value: Frequency) => void
}

// Starting values when switching kind.
const DEFAULTS = {
  daily: { kind: 'daily' },
  weekdays: { kind: 'weekdays', days: [1, 2, 3, 4, 5] },
  timesPerWeek: { kind: 'timesPerWeek', times: 3 },
  interval: { kind: 'interval', everyDays: 2 },
} as const satisfies { [K in Frequency['kind']]: Extract<Frequency, { kind: K }> }

const LABELS = {
  daily: 'Daily',
  weekdays: 'Specific days',
  timesPerWeek: 'Times per week',
  interval: 'Every few days',
} as const satisfies Record<Frequency['kind'], string>

/** Number input that hands back an int; the schema enforces the range on save. */
const toInt = (raw: string) => Math.trunc(Number(raw)) || 0

export const FrequencyField = ({ value, onChange }: Props) => {
  const toggleDay = (days: readonly Weekday[], day: Weekday) => {
    const next = days.includes(day) ? days.filter((d) => d !== day) : [...days, day]
    if (next.length === 0) return
    onChange(next.length === 7 ? DEFAULTS.daily : { kind: 'weekdays', days: next })
  }

  const detail = (() => {
    switch (value.kind) {
      case 'daily':
        return null
      case 'weekdays':
        return (
          <fieldset className="flex flex-wrap gap-1">
            <legend className="sr-only">Repeat on</legend>
            {WEEKDAYS_MON_FIRST.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={value.days.includes(d)}
                onClick={() => toggleDay(value.days, d)}
                className={`h-9 min-w-10 rounded-md px-1.5 text-xs ${value.days.includes(d) ? 'bg-accent text-white' : 'bg-surface-2 text-muted'}`}
              >
                {WEEKDAY_SHORT[d]}
              </button>
            ))}
          </fieldset>
        )
      case 'timesPerWeek':
        return (
          <label className="flex items-center gap-2 text-sm text-muted">
            <input
              type="number"
              min={1}
              max={MAX_TIMES_PER_WEEK}
              value={value.times}
              onChange={(e) => onChange({ kind: 'timesPerWeek', times: toInt(e.target.value) })}
              className={`${FIELD} w-20`}
            />
            days per week (max {MAX_TIMES_PER_WEEK})
          </label>
        )
      case 'interval':
        return (
          <label className="flex items-center gap-2 text-sm text-muted">
            Every
            <input
              type="number"
              min={2}
              max={MAX_INTERVAL_DAYS}
              value={value.everyDays}
              onChange={(e) => onChange({ kind: 'interval', everyDays: toInt(e.target.value) })}
              className={`${FIELD} w-20`}
            />
            days
          </label>
        )
    }
  })()

  return (
    <div className="flex flex-col gap-2">
      <select
        aria-label="Frequency"
        value={value.kind}
        onChange={(e) => onChange(DEFAULTS[e.target.value as Frequency['kind']])}
        className={FIELD}
      >
        {Object.entries(LABELS).map(([kind, label]) => (
          <option key={kind} value={kind}>
            {label}
          </option>
        ))}
      </select>
      {detail}
    </div>
  )
}
