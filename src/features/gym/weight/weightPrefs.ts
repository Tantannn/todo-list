import { useSyncExternalStore } from 'react'
import { z } from 'zod'
import { DEFAULT_BAR_KG, type WeightPrefs } from './weightLogic'

// Device-local preference (like theme), shared by the gym header and every set row.
const KEY = 'gymWeightPrefs'

const prefsSchema = z.object({
  unit: z.enum(['kg', 'lb']).catch('kg'),
  barKg: z.number().min(0).max(100).catch(DEFAULT_BAR_KG),
  perSide: z.record(z.string(), z.boolean()).catch({}),
})

const DEFAULTS: WeightPrefs = { unit: 'kg', barKg: DEFAULT_BAR_KG, perSide: {} }

const load = (): WeightPrefs => {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? prefsSchema.parse(JSON.parse(raw)) : DEFAULTS
  } catch {
    return DEFAULTS
  }
}

let current = load()
const listeners = new Set<() => void>()

export const setWeightPrefs = (patch: Partial<WeightPrefs>): void => {
  current = { ...current, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    /* non-critical */
  }
  listeners.forEach((l) => l())
}

export const togglePerSide = (exerciseId: string, isPerSide: boolean): void =>
  setWeightPrefs({ perSide: { ...current.perSide, [exerciseId]: !isPerSide } })

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const useWeightPrefs = (): WeightPrefs => useSyncExternalStore(subscribe, () => current)
