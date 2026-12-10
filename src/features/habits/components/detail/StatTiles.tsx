import { CalendarCheck, Flame, Percent, Zap, type LucideIcon } from 'lucide-react'

type Tile = { readonly label: string; readonly value: number; readonly unit: string; readonly icon: LucideIcon; readonly iconClass: string }

type Props = {
  readonly monthCheckIns: number
  readonly totalCheckIns: number
  readonly monthRatePct: number
  readonly streak: number
  /** Target number of check-in days, or null for forever. */
  readonly goalDays: number | null
}

export const StatTiles = ({ monthCheckIns, totalCheckIns, monthRatePct, streak, goalDays }: Props) => {
  const tiles: readonly Tile[] = [
    { label: 'Monthly check-ins', value: monthCheckIns, unit: 'Days', icon: CalendarCheck, iconClass: 'text-prio-low' },
    { label: 'Total check-ins', value: totalCheckIns, unit: 'Days', icon: Zap, iconClass: 'text-accent' },
    { label: 'Monthly check-in rate', value: monthRatePct, unit: '%', icon: Percent, iconClass: 'text-prio-medium' },
    { label: 'Current streak', value: streak, unit: 'Days', icon: Flame, iconClass: 'text-prio-high' },
  ]
  return (
    <>
      {goalDays !== null && (
        <div className="rounded-xl bg-surface-2 p-3">
          <div className="mb-2 flex text-xs text-muted">
            <span className="flex-1">Goal</span>
            <span>
              {Math.min(totalCheckIns, goalDays)} / {goalDays} days
            </span>
          </div>
          <progress
            value={Math.min(totalCheckIns, goalDays)}
            max={goalDays}
            aria-label="Goal days progress"
            className="h-2 w-full overflow-hidden rounded-full accent-accent [&::-webkit-progress-bar]:bg-bg [&::-webkit-progress-value]:bg-accent" />
        </div>
      )}
      <dl className="grid grid-cols-2 gap-2">
        {tiles.map(({ label, value, unit, icon: Icon, iconClass }) => (
          <div key={label} className="rounded-xl bg-surface-2 p-3">
            <dt className="flex items-center gap-1 text-xs text-muted">
              <Icon className={`size-3.5 ${iconClass}`} aria-hidden />
              {label}
            </dt>
            <dd className="mt-1 text-xl font-semibold">
              {value} <span className="text-xs font-normal text-muted">{unit}</span>
            </dd>
          </div>
        ))}
      </dl>
    </>
  )
}
