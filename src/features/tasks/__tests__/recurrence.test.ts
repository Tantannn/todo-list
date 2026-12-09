import { describe, expect, it } from 'vitest'
import { nextOccurrence, presetToRule, ruleToPreset } from '../recurrence'

describe('nextOccurrence', () => {
  it('advances an all-day daily task by one day', () => {
    expect(nextOccurrence('FREQ=DAILY', '2026-12-09')).toBe('2026-12-10')
  })

  it('advances weekly across a month boundary', () => {
    expect(nextOccurrence('FREQ=WEEKLY', '2026-12-29')).toBe('2027-01-05')
  })

  it('keeps local wall-clock time for timed tasks', () => {
    const due = new Date(2026, 11, 9, 9, 30).toISOString()
    const next = new Date(nextOccurrence('FREQ=DAILY', due)!)
    expect([next.getDate(), next.getHours(), next.getMinutes()]).toEqual([10, 9, 30])
  })

  it('anchors to today when there is no due date', () => {
    expect(nextOccurrence('FREQ=DAILY', null, new Date(2026, 11, 9))).toBe('2026-12-10')
  })

  it('returns null when the rule has ended', () => {
    expect(nextOccurrence('FREQ=DAILY;COUNT=1', '2026-12-09')).toBeNull()
  })
})

describe('presets', () => {
  it('round-trips presets and flags custom rules', () => {
    expect(presetToRule('weekly')).toBe('FREQ=WEEKLY')
    expect(ruleToPreset('FREQ=WEEKLY')).toBe('weekly')
    expect(ruleToPreset('FREQ=WEEKLY;BYDAY=MO,WE')).toBe('custom')
    expect(ruleToPreset(null)).toBe('none')
  })
})
