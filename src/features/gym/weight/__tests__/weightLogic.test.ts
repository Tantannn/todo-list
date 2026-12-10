import { describe, expect, it } from 'vitest'
import { displayWeight, entryFor, formatTotal, storedWeight, type WeightPrefs } from '../weightLogic'

const kg: WeightPrefs = { unit: 'kg', barKg: 20, perSide: {} }
const lb: WeightPrefs = { unit: 'lb', barKg: 20, perSide: {} }

describe('per side', () => {
  it('20kg per side on a 20kg bar is 60kg total', () => {
    expect(storedWeight(20, 'perSide', kg)).toBe(60)
    expect(displayWeight(60, 'perSide', kg)).toBe(20)
  })

  it('never shows negative plates when total is below the bar', () => {
    expect(displayWeight(10, 'perSide', kg)).toBe(0)
  })
})

describe('lb', () => {
  it('round-trips 45 lb', () => {
    const stored = storedWeight(45, 'total', lb)
    expect(stored).toBeCloseTo(20.41, 2)
    expect(displayWeight(stored, 'total', lb)).toBe(45)
  })

  it('formats totals in the chosen unit', () => {
    expect(formatTotal(60, 'lb')).toBe('132.28')
    expect(formatTotal(60, 'kg')).toBe('60')
  })
})

describe('entryFor', () => {
  it('defaults barbell to per side, others to total, override wins', () => {
    expect(entryFor('bench-press-barbell', kg)).toBe('perSide')
    expect(entryFor('bench-press-dumbbell', kg)).toBe('total')
    expect(entryFor('bench-press-barbell', { ...kg, perSide: { 'bench-press-barbell': false } })).toBe('total')
    expect(entryFor(undefined, kg)).toBe('total')
  })
})
