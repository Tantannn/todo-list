import { EXERCISE_LIBRARY } from '../exercises/exerciseLibrary'

// Storage is always the TOTAL load in kg. Unit and per-side entry exist only at input/display.
export const KG_PER_LB = 0.45359237
export const DEFAULT_BAR_KG = 20

export type WeightUnit = 'kg' | 'lb'
export type WeightEntry = 'total' | 'perSide'

export type WeightPrefs = {
  readonly unit: WeightUnit
  readonly barKg: number
  /** Per-exercise override of the per-side default; key = exerciseId. */
  readonly perSide: Readonly<Record<string, boolean>>
}

const round2 = (n: number) => Math.round(n * 100) / 100

export const kgToUnit = (kg: number, unit: WeightUnit): number => (unit === 'kg' ? kg : kg / KG_PER_LB)
export const unitToKg = (value: number, unit: WeightUnit): number => (unit === 'kg' ? value : value * KG_PER_LB)

/** Barbell exercises default to per-side entry; everything else to total. */
export const entryFor = (exerciseId: string | undefined, prefs: WeightPrefs): WeightEntry => {
  if (!exerciseId) return 'total'
  const override = prefs.perSide[exerciseId]
  const isBarbell = EXERCISE_LIBRARY.some((e) => e.id === exerciseId && e.equipment === 'barbell')
  return (override ?? isBarbell) ? 'perSide' : 'total'
}

/** Stored total kg -> the number shown in the field (plates on one side when per-side). */
export const displayWeight = (totalKg: number, entry: WeightEntry, prefs: WeightPrefs): number => {
  const kg = entry === 'perSide' ? Math.max(0, (totalKg - prefs.barKg) / 2) : totalKg
  return round2(kgToUnit(kg, prefs.unit))
}

/** Typed number -> stored total kg. Per side: both sides + the bar. */
export const storedWeight = (typed: number, entry: WeightEntry, prefs: WeightPrefs): number => {
  const kg = unitToKg(typed, prefs.unit)
  return entry === 'perSide' ? kg * 2 + prefs.barKg : kg
}

/** Total kg as a label in the user's unit, e.g. "132.3". */
export const formatTotal = (totalKg: number, unit: WeightUnit): string => String(round2(kgToUnit(totalKg, unit)))
