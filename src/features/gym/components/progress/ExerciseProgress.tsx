import { useState } from 'react'
import {
  exerciseOptions,
  exerciseSeries,
  METRIC_INFO,
  METRICS_FOR,
  type ExerciseMetric,
} from '../../progress/progressLogic'
import { trackFor } from '../../progress/trackLogic'
import type { Workout } from '../../types'
import { useWeightPrefs } from '../../weight/weightPrefs'
import { formatMetric } from './formatMetric'
import { MetricToggle } from './MetricToggle'
import { TrendChart } from './TrendChart'

export const ExerciseProgress = ({ workouts }: { readonly workouts: readonly Workout[] }) => {
  const { unit } = useWeightPrefs()
  const options = exerciseOptions(workouts)
  const [pickedKey, setPickedKey] = useState<string | null>(null)
  const [pickedMetric, setPickedMetric] = useState<ExerciseMetric | null>(null)
  const selected = options.find((o) => o.key === pickedKey) ?? options[0]
  if (!selected) return null

  const metrics: readonly ExerciseMetric[] = METRICS_FOR[trackFor(selected.exerciseId)]
  // A metric picked for another exercise type falls back to this type's first metric.
  const metric = pickedMetric && metrics.includes(pickedMetric) ? pickedMetric : metrics[0]
  const { label, kind } = METRIC_INFO[metric]
  const points = exerciseSeries(workouts, selected, metric)
  const format = (v: number) => formatMetric(kind, v, unit)
  const first = points[0]
  const last = points.at(-1)

  return (
    <section aria-labelledby="exercise-progress-heading" className="space-y-3 rounded-xl bg-surface p-4">
      <div className="flex items-center gap-2">
        <h2 id="exercise-progress-heading" className="flex-1 font-semibold">
          Exercise progress
        </h2>
        <label htmlFor="progress-exercise" className="sr-only">
          Exercise
        </label>
        <select
          id="progress-exercise"
          value={selected.key}
          onChange={(e) => setPickedKey(e.target.value)}
          className="h-11 min-w-0 rounded-lg bg-surface-2 px-2 text-fg outline-none focus:ring-2 focus:ring-accent"
        >
          {options.map((o) => (
            <option key={o.key} value={o.key}>
              {o.name}
            </option>
          ))}
        </select>
      </div>
      <MetricToggle
        label="Exercise metric"
        options={metrics.map((m) => ({ value: m, label: METRIC_INFO[m].label }))}
        value={metric}
        onChange={setPickedMetric}
      />
      {first && last ? (
        <>
          <TrendChart points={points} kind="line" format={format} title={`${selected.name} ${label}`} />
          <p className="text-sm text-muted">
            {points.length} sessions · {label} {format(first.value)} → {format(last.value)} · best{' '}
            {format(Math.max(...points.map((p) => p.value)))}
          </p>
        </>
      ) : (
        <p className="text-sm text-muted">
          No {label.toLowerCase()} logged for {selected.name} yet.
        </p>
      )}
    </section>
  )
}
