import { EXERCISE_LIBRARY } from '../exercises/exerciseLibrary'
import { formatTotal, type WeightEntry, type WeightUnit } from '../weight/weightLogic'

/** Which fields a set records. Storage units: kg, seconds, metres. */
export type Track = 'weightReps' | 'reps' | 'duration' | 'distanceDuration'

// Exceptions to the equipment/muscle rule below.
const TRACK_OVERRIDES: Readonly<Record<string, Track>> = {
  plank: 'duration',
  'side-plank': 'duration',
  'hollow-hold': 'duration',
  'dead-hang': 'duration',
  'plate-pinch': 'duration',
  running: 'distanceDuration',
  'treadmill-machine': 'distanceDuration',
  'cycling-machine': 'distanceDuration',
  'rowing-machine': 'distanceDuration',
  'elliptical-machine': 'distanceDuration',
}

export const trackFor = (exerciseId: string | undefined): Track => {
  if (!exerciseId) return 'weightReps'
  const override = TRACK_OVERRIDES[exerciseId]
  if (override) return override
  const ex = EXERCISE_LIBRARY.find((e) => e.id === exerciseId)
  if (ex?.muscle === 'cardio') return 'duration'
  if (ex?.equipment === 'bodyweight') return 'reps'
  return 'weightReps'
}

// --- Duration: stored as seconds, typed as "m:ss", "h:mm:ss" or plain seconds ---

export const MAX_DURATION_SEC = 24 * 3600

export const parseDuration = (text: string): number | null => {
  const t = text.trim()
  if (t === '') return null
  const parts = t.split(':')
  if (parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) return null
  const sec = parts.reduce((acc, p) => acc * 60 + Number(p), 0)
  return Math.min(sec, MAX_DURATION_SEC)
}

export const formatDuration = (sec: number): string => {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = String(sec % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

// --- Distance: stored as metres, shown as km (or miles when the weight unit is lb) ---

const M_PER_MI = 1609.344
export const distanceUnit = (unit: WeightUnit) => (unit === 'lb' ? 'mi' : 'km')
export const metresToDisplay = (m: number, unit: WeightUnit) =>
  Math.round((m / (unit === 'lb' ? M_PER_MI : 1000)) * 100) / 100
export const displayToMetres = (v: number, unit: WeightUnit) => Math.round(v * (unit === 'lb' ? M_PER_MI : 1000))

export type SetValues = {
  readonly weightKg: number | null
  readonly reps: number | null
  readonly durationSec: number | null
  readonly distanceM: number | null
}

/** Compact one-line summary for the PREVIOUS column, e.g. "60 × 8", "× 12", "1:30", "5 km · 25:00". */
export const formatSetSummary = (s: SetValues, track: Track, unit: WeightUnit): string => {
  switch (track) {
    case 'weightReps':
      return `${formatTotal(s.weightKg ?? 0, unit)} × ${s.reps ?? 0}`
    case 'reps':
      return `× ${s.reps ?? 0}`
    case 'duration':
      return formatDuration(s.durationSec ?? 0)
    case 'distanceDuration':
      return `${metresToDisplay(s.distanceM ?? 0, unit)} ${distanceUnit(unit)} · ${formatDuration(s.durationSec ?? 0)}`
  }
}

/** Column headers matching the two value cells of a set row. */
export const trackHeaders = (track: Track, entry: WeightEntry, unit: WeightUnit): readonly [string, string] => {
  switch (track) {
    case 'weightReps':
      return [entry === 'perSide' ? `${unit}/side` : unit, 'Reps']
    case 'reps':
      return ['', 'Reps']
    case 'duration':
      return ['', 'Time']
    case 'distanceDuration':
      return [distanceUnit(unit), 'Time']
  }
}
