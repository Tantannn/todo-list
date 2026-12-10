import { matchesExercise, normalizeExerciseName } from '../exercises/exerciseLogic'
import type { SetValues, Track } from './trackLogic'
import type { ExerciseRef, Workout } from '../types'

export type ExerciseOption = ExerciseRef & { readonly key: string }

/**
 * Distinct exercises across history, sorted by name. Keyed by exerciseId; name-only (legacy)
 * entries are folded into an id entry with the same name.
 */
export const exerciseOptions = (workouts: readonly Workout[]): ExerciseOption[] => {
  const byKey = new Map<string, ExerciseOption>()
  for (const w of workouts)
    for (const e of w.exercises) {
      const key = e.exerciseId ?? `name:${normalizeExerciseName(e.name)}`
      if (!byKey.has(key)) byKey.set(key, { key, exerciseId: e.exerciseId, name: e.name.trim() })
    }
  const withId = new Set([...byKey.values()].filter((o) => o.exerciseId).map((o) => normalizeExerciseName(o.name)))
  return [...byKey.values()]
    .filter((o) => o.exerciseId || !withId.has(normalizeExerciseName(o.name)))
    .sort((a, b) => a.name.localeCompare(b.name))
}

/** Epley one-rep-max estimate; a single rep is the lift itself. */
export const estimate1rm = (kg: number, reps: number): number =>
  reps <= 1 ? kg : Math.round(kg * (1 + reps / 30) * 10) / 10

// --- Per exercise: which numbers can be charted depends on what the exercise tracks ---

export type ExerciseMetric =
  | 'topKg'
  | 'e1rmKg'
  | 'volumeKg'
  | 'maxReps'
  | 'totalReps'
  | 'longestSec'
  | 'totalSec'
  | 'distanceM'

/** How a metric's value is displayed: kg, a plain count, seconds or metres. */
export type MetricKind = 'weight' | 'count' | 'time' | 'distance'

export const METRIC_INFO = {
  topKg: { label: 'Top set', kind: 'weight' },
  e1rmKg: { label: 'Est. 1RM', kind: 'weight' },
  volumeKg: { label: 'Volume', kind: 'weight' },
  maxReps: { label: 'Max reps', kind: 'count' },
  totalReps: { label: 'Total reps', kind: 'count' },
  longestSec: { label: 'Longest', kind: 'time' },
  totalSec: { label: 'Total time', kind: 'time' },
  distanceM: { label: 'Distance', kind: 'distance' },
} as const satisfies Record<ExerciseMetric, { label: string; kind: MetricKind }>

export const METRICS_FOR = {
  weightReps: ['topKg', 'e1rmKg', 'volumeKg'],
  reps: ['maxReps', 'totalReps'],
  duration: ['longestSec', 'totalSec'],
  distanceDuration: ['distanceM', 'totalSec'],
} as const satisfies Record<Track, readonly ExerciseMetric[]>

const sum = (ns: readonly number[]) => ns.reduce((a, b) => a + b, 0)
const max = (ns: readonly number[]) => (ns.length ? Math.max(...ns) : 0)

const metricValue = (metric: ExerciseMetric, sets: readonly SetValues[]): number => {
  switch (metric) {
    case 'topKg':
      return max(sets.map((s) => s.weightKg ?? 0))
    case 'e1rmKg':
      return max(sets.map((s) => estimate1rm(s.weightKg ?? 0, s.reps ?? 0)))
    case 'volumeKg':
      return Math.round(sum(sets.map((s) => (s.weightKg ?? 0) * (s.reps ?? 0))))
    case 'maxReps':
      return max(sets.map((s) => s.reps ?? 0))
    case 'totalReps':
      return sum(sets.map((s) => s.reps ?? 0))
    case 'longestSec':
      return max(sets.map((s) => s.durationSec ?? 0))
    case 'totalSec':
      return sum(sets.map((s) => s.durationSec ?? 0))
    case 'distanceM':
      return sum(sets.map((s) => s.distanceM ?? 0))
  }
}

export type SeriesPoint = { readonly time: number; readonly value: number }

/** One point per workout that logged this exercise, oldest first; zero values are skipped. */
export const exerciseSeries = (
  workouts: readonly Workout[],
  ref: ExerciseRef,
  metric: ExerciseMetric,
): SeriesPoint[] =>
  workouts
    .flatMap((w) => {
      const sets = w.exercises.filter((e) => matchesExercise(e, ref)).flatMap((e) => e.sets)
      const value = sets.length ? metricValue(metric, sets) : 0
      return value > 0 ? [{ time: Date.parse(w.startedAt), value }] : []
    })
    .sort((a, b) => a.time - b.time)

// --- Overall: totals per local week (Monday start) ---

export type WeekTotals = {
  readonly time: number
  readonly workouts: number
  readonly volumeKg: number
  readonly durationSec: number
}

export const weekStart = (d: Date): Date => {
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  s.setDate(s.getDate() - ((s.getDay() + 6) % 7))
  return s
}

const workoutVolume = (w: Workout) =>
  sum(w.exercises.flatMap((e) => e.sets.map((s) => (s.weightKg ?? 0) * (s.reps ?? 0))))

/** The last `weeks` weeks ending with the current one, oldest first; empty weeks included. */
export const weeklyTotals = (workouts: readonly Workout[], now: Date, weeks = 12): WeekTotals[] => {
  const current = weekStart(now)
  const starts = Array.from({ length: weeks }, (_, i) => {
    const d = new Date(current)
    d.setDate(d.getDate() - (weeks - 1 - i) * 7)
    return d.getTime()
  })
  const totals = starts.map((time) => ({ time, workouts: 0, volumeKg: 0, durationSec: 0 }))
  for (const w of workouts) {
    const i = starts.indexOf(weekStart(new Date(w.startedAt)).getTime())
    if (i === -1) continue
    totals[i].workouts += 1
    totals[i].volumeKg += Math.round(workoutVolume(w))
    totals[i].durationSec += w.durationSec
  }
  return totals
}

export type OverallStats = {
  readonly totalWorkouts: number
  readonly thisWeek: number
  readonly avgPerWeek: number
  readonly totalVolumeKg: number
}

export const overallStats = (workouts: readonly Workout[], weeks: readonly WeekTotals[]): OverallStats => ({
  totalWorkouts: workouts.length,
  thisWeek: weeks.at(-1)?.workouts ?? 0,
  avgPerWeek: weeks.length ? Math.round((sum(weeks.map((w) => w.workouts)) / weeks.length) * 10) / 10 : 0,
  totalVolumeKg: Math.round(sum(workouts.map(workoutVolume))),
})
