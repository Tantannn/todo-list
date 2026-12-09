import { RRule, type Frequency } from 'rrule'
import { isDateOnly, toDayKey } from '@/core/dates'

// rrule computes in UTC. We pass "floating" dates (local wall-clock stored in UTC fields)
// so DST shifts and time zones never move a 9:00 task to 8:00 or to the wrong day.
const toFloating = (iso: string): Date => {
  if (isDateOnly(iso)) return new Date(`${iso}T00:00:00Z`)
  const d = new Date(iso)
  return new Date(
    Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()),
  )
}

const fromFloating = (f: Date, dateOnly: boolean): string =>
  dateOnly
    ? f.toISOString().slice(0, 10)
    : new Date(
        f.getUTCFullYear(),
        f.getUTCMonth(),
        f.getUTCDate(),
        f.getUTCHours(),
        f.getUTCMinutes(),
      ).toISOString()

/** Next due date strictly after the current one, or null if the rule has ended. */
export const nextOccurrence = (rule: string, dueDate: string | null, today = new Date()): string | null => {
  const anchor = dueDate ?? toDayKey(today)
  const start = toFloating(anchor)
  const next = new RRule({ ...RRule.parseString(rule), dtstart: start }).after(start, false)
  return next ? fromFloating(next, isDateOnly(anchor)) : null
}

export const RECURRENCE_PRESETS = ['none', 'daily', 'weekly', 'monthly'] as const
export type RecurrencePreset = (typeof RECURRENCE_PRESETS)[number] | 'custom'

const PRESET_FREQ = {
  daily: RRule.DAILY,
  weekly: RRule.WEEKLY,
  monthly: RRule.MONTHLY,
} satisfies Record<Exclude<RecurrencePreset, 'none' | 'custom'>, Frequency>

export const presetToRule = (preset: (typeof RECURRENCE_PRESETS)[number]): string | null =>
  preset === 'none'
    ? null
    : RRule.optionsToString({ freq: PRESET_FREQ[preset] }).replace(/^RRULE:/, '')

/** 'custom' for rules a preset can't express (e.g. AI-parsed "every Mon and Wed"). */
export const ruleToPreset = (rule: string | null): RecurrencePreset => {
  if (!rule) return 'none'
  const match = (['daily', 'weekly', 'monthly'] as const).find((p) => presetToRule(p) === rule)
  return match ?? 'custom'
}

export const describeRule = (rule: string): string => {
  try {
    return RRule.fromString(rule).toText()
  } catch {
    return 'Repeats'
  }
}
