import { useState } from 'react'
import { overallStats, weeklyTotals, type MetricKind, type WeekTotals } from '../../progress/progressLogic'
import type { Workout } from '../../types'
import { useWeightPrefs } from '../../weight/weightPrefs'
import { formatMetric } from './formatMetric'
import { MetricToggle } from './MetricToggle'
import { TrendChart } from './TrendChart'

type WeekMetric = 'workouts' | 'volumeKg' | 'durationSec'

const WEEK_METRICS = {
  workouts: { label: 'Workouts', kind: 'count' },
  volumeKg: { label: 'Volume', kind: 'weight' },
  durationSec: { label: 'Time', kind: 'time' },
} as const satisfies Record<WeekMetric, { label: string; kind: MetricKind }>

const WEEKS = 12

const Stat = ({ label, value }: { readonly label: string; readonly value: string }) => (
  <div className="rounded-lg bg-surface-2 px-3 py-2">
    <dt className="text-xs text-muted">{label}</dt>
    <dd className="text-lg font-semibold tabular-nums">{value}</dd>
  </div>
)

export const OverallProgress = ({ workouts }: { readonly workouts: readonly Workout[] }) => {
  const { unit } = useWeightPrefs()
  const [metric, setMetric] = useState<WeekMetric>('workouts')
  const weeks: WeekTotals[] = weeklyTotals(workouts, new Date(), WEEKS)
  const stats = overallStats(workouts, weeks)
  const { label, kind } = WEEK_METRICS[metric]

  return (
    <section aria-labelledby="overall-progress-heading" className="space-y-3 rounded-xl bg-surface p-4">
      <h2 id="overall-progress-heading" className="font-semibold">
        Overall
      </h2>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Workouts" value={String(stats.totalWorkouts)} />
        <Stat label="This week" value={String(stats.thisWeek)} />
        <Stat label={`Avg / week (${WEEKS}w)`} value={String(stats.avgPerWeek)} />
        <Stat label="Total volume" value={formatMetric('weight', stats.totalVolumeKg, unit)} />
      </dl>
      <MetricToggle
        label="Weekly metric"
        options={(Object.keys(WEEK_METRICS) as WeekMetric[]).map((m) => ({ value: m, label: WEEK_METRICS[m].label }))}
        value={metric}
        onChange={setMetric}
      />
      <TrendChart
        points={weeks.map((w) => ({ time: w.time, value: w[metric] }))}
        kind="bar"
        format={(v) => formatMetric(kind, v, unit)}
        title={`${label} per week`}
      />
    </section>
  )
}
