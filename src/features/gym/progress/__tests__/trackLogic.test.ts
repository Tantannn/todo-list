import { describe, expect, it } from 'vitest'
import {
  displayToMetres,
  formatDuration,
  formatSetSummary,
  metresToDisplay,
  parseDuration,
  trackFor,
} from '../trackLogic'

describe('trackFor', () => {
  it('uses overrides, then cardio/bodyweight rules, else weight × reps', () => {
    expect(trackFor('plank')).toBe('duration')
    expect(trackFor('running')).toBe('distanceDuration')
    expect(trackFor('assault-bike-machine')).toBe('duration')
    expect(trackFor('push-up')).toBe('reps')
    expect(trackFor('bench-press-barbell')).toBe('weightReps')
    expect(trackFor(undefined)).toBe('weightReps')
  })
})

describe('duration', () => {
  it('parses m:ss, h:mm:ss and plain seconds', () => {
    expect(parseDuration('1:30')).toBe(90)
    expect(parseDuration('1:00:05')).toBe(3605)
    expect(parseDuration('45')).toBe(45)
    expect(parseDuration('')).toBeNull()
    expect(parseDuration('1:x')).toBeNull()
  })

  it('formats back', () => {
    expect(formatDuration(90)).toBe('1:30')
    expect(formatDuration(3605)).toBe('1:00:05')
  })
})

describe('distance', () => {
  it('round-trips km and miles', () => {
    expect(displayToMetres(5, 'kg')).toBe(5000)
    expect(metresToDisplay(5000, 'kg')).toBe(5)
    expect(metresToDisplay(displayToMetres(3.1, 'lb'), 'lb')).toBe(3.1)
  })
})

describe('formatSetSummary', () => {
  const s = { weightKg: 60, reps: 8, durationSec: 1500, distanceM: 5000 }
  it('summarises per track', () => {
    expect(formatSetSummary(s, 'weightReps', 'kg')).toBe('60 × 8')
    expect(formatSetSummary(s, 'reps', 'kg')).toBe('× 8')
    expect(formatSetSummary(s, 'duration', 'kg')).toBe('25:00')
    expect(formatSetSummary(s, 'distanceDuration', 'kg')).toBe('5 km · 25:00')
  })
})
