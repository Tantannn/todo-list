// Due dates are ISO strings: 'YYYY-MM-DD' (all-day) or a full ISO datetime (timed).
// Day keys are local 'YYYY-MM-DD' strings, so they compare lexicographically.

const pad = (n: number) => String(n).padStart(2, '0')

export const toDayKey = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const isDateOnly = (iso: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(iso)

export const dueDayKey = (iso: string): string => (isDateOnly(iso) ? iso : toDayKey(new Date(iso)))

export const addDays = (d: Date, days: number): Date => {
  const next = new Date(d)
  next.setDate(next.getDate() + days)
  return next
}

export const toTimeInput = (iso: string): string => {
  if (isDateOnly(iso)) return ''
  const d = new Date(iso)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Builds a due date from <input type=date> + optional <input type=time> values. */
export const fromInputs = (day: string, time: string): string | null => {
  if (!day) return null
  if (!time) return day
  return new Date(`${day}T${time}`).toISOString()
}

export const formatDue = (iso: string, today: Date = new Date()): string => {
  const key = dueDayKey(iso)
  const todayKey = toDayKey(today)
  const label =
    key === todayKey
      ? 'Today'
      : key === toDayKey(addDays(today, 1))
        ? 'Tomorrow'
        : new Date(`${key}T00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  return isDateOnly(iso) ? label : `${label} ${toTimeInput(iso)}`
}

/** Detail-panel label, TickTick-style: "Today, 9 Dec, 20:00" / "Wed, 16 Dec". */
export const formatDueLong = (iso: string, today: Date = new Date()): string => {
  const key = dueDayKey(iso)
  const day = new Date(`${key}T00:00`)
  const relative =
    key === toDayKey(today) ? 'Today' : key === toDayKey(addDays(today, 1)) ? 'Tomorrow' : key === toDayKey(addDays(today, -1)) ? 'Yesterday' : null
  const date = day.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
  const head = relative ? `${relative}, ${date}` : `${day.toLocaleDateString(undefined, { weekday: 'short' })}, ${date}`
  return isDateOnly(iso) ? head : `${head}, ${toTimeInput(iso)}`
}
