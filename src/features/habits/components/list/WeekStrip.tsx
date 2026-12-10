import { fromDayKey } from '../../habitLogic'
import type { DayProgress } from '../../habitStats'
import { ProgressRing } from './ProgressRing'

type Props = {
  readonly days: readonly string[]
  readonly todayKey: string
  readonly selected: string
  readonly progressFor: (dayKey: string) => DayProgress
  readonly onSelect: (dayKey: string) => void
}

/** Last 7 days; picking one sets which day the habit rows check in for. */
export const WeekStrip = ({ days, todayKey, selected, progressFor, onSelect }: Props) => (
  <ol className="grid grid-cols-7 gap-1" aria-label="Pick a day">
    {days.map((key) => {
      const date = fromDayKey(key)
      const progress = progressFor(key)
      const label = date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
      return (
        <li key={key}>
          <button
            type="button"
            aria-pressed={key === selected}
            aria-label={`${label}: ${progress.done} of ${progress.due} done`}
            onClick={() => onSelect(key)}
            className={`flex w-full flex-col items-center gap-1 rounded-xl py-2 text-xs hover:bg-surface-2 ${key === selected ? 'bg-surface-2' : ''} ${key === todayKey ? 'text-accent' : 'text-muted'}`}
          >
            <span aria-hidden>{date.toLocaleDateString(undefined, { weekday: 'short' })}</span>
            <span aria-hidden className="font-semibold">
              {date.getDate()}
            </span>
            <ProgressRing progress={progress} />
          </button>
        </li>
      )
    })}
  </ol>
)
