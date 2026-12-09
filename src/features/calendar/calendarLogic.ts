import { z } from 'zod'
import { isDateOnly, toDayKey } from '@/core/dates'
import type { Task } from '@/features/tasks'

/** 'YYYY-MM', e.g. '2026-12'. Validate URL params with this schema. */
export const monthKeySchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)
export type MonthKey = z.infer<typeof monthKeySchema>

const pad = (n: number) => String(n).padStart(2, '0')
const toMonthKey = (d: Date): MonthKey => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`

export const currentMonth = (now: Date = new Date()): MonthKey => toMonthKey(now)

/** Month containing the midpoint of a visible range (end exclusive), so padded weeks don't count. */
export const monthOfRange = (start: Date, end: Date): MonthKey =>
  toMonthKey(new Date((start.getTime() + end.getTime()) / 2))

export type CalendarEvent = {
  readonly id: string
  readonly title: string
  readonly start: string
  readonly allDay: boolean
  readonly classNames: readonly string[]
  readonly editable: boolean
}

/** Tasks with a due date as calendar events; class names drive priority color and completed dimming. */
export const tasksToEvents = (tasks: readonly Task[]): CalendarEvent[] =>
  tasks.flatMap((t) =>
    t.dueDate && t.deletedAt === null
      ? [
          {
            id: t.id,
            title: t.title,
            start: t.dueDate,
            allDay: isDateOnly(t.dueDate),
            editable: t.status === 'open',
            classNames: [`cal-prio-${t.priority}`, ...(t.status !== 'open' ? ['cal-done'] : [])],
          },
        ]
      : [],
  )

/** Due date for a dropped event: all-day keeps a local 'YYYY-MM-DD', timed stores full ISO. */
export const dropDueDate = (start: Date, allDay: boolean): string =>
  allDay ? toDayKey(start) : start.toISOString()
