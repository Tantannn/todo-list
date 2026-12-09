import { addDays, dueDayKey, fromInputs, toDayKey, toTimeInput } from '@/core/dates'
import { nextOccurrence } from './recurrence'
import { PRIORITIES, type Task, type TaskPatch, type ViewKey } from './types'

/** Recurring tasks roll forward to the next due date instead of completing (TickTick-style). */
export const completionPatch = (task: Task, now = new Date()): TaskPatch => {
  const stamp = now.toISOString()
  if (task.isCompleted) return { isCompleted: false, completedAt: null, updatedAt: stamp }
  const next = task.rrule ? nextOccurrence(task.rrule, task.dueDate, now) : null
  if (next) {
    return {
      dueDate: next,
      subtasks: task.subtasks.map((s) => ({ ...s, isCompleted: false })),
      updatedAt: stamp,
    }
  }
  return { isCompleted: true, completedAt: stamp, updatedAt: stamp }
}

/** Skip this occurrence: move to the next one without completing. Null if not repeating/ended. */
export const skipPatch = (task: Task, now = new Date()): TaskPatch | null => {
  const next = task.rrule ? nextOccurrence(task.rrule, task.dueDate, now) : null
  return next ? { dueDate: next, updatedAt: now.toISOString() } : null
}

/** Due `days` from today (null clears), keeping the task's time of day if it has one. */
export const reschedulePatch = (task: Task, days: number | null, today = new Date()): TaskPatch => {
  if (days === null) return { dueDate: null }
  const time = task.dueDate ? toTimeInput(task.dueDate) : ''
  return { dueDate: fromInputs(toDayKey(addDays(today, days)), time) }
}

export const filterForView = (tasks: readonly Task[], view: ViewKey, today = new Date()): Task[] => {
  if (view.kind === 'list') return tasks.filter((t) => !t.isCompleted && t.listId === view.listId)
  if (view.kind === 'tag') return tasks.filter((t) => !t.isCompleted && t.tags.includes(view.tag))
  const todayKey = toDayKey(today)
  const weekKey = toDayKey(addDays(today, 7))
  switch (view.view) {
    case 'inbox':
      return tasks.filter((t) => !t.isCompleted && t.listId === null)
    case 'today':
      return tasks.filter((t) => !t.isCompleted && t.dueDate && dueDayKey(t.dueDate) <= todayKey)
    case 'week':
      return tasks.filter((t) => !t.isCompleted && t.dueDate && dueDayKey(t.dueDate) <= weekKey)
    case 'completed':
      return tasks
        .filter((t) => t.isCompleted)
        .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
  }
}

export type GroupId = 'overdue' | 'today' | 'upcoming' | 'noDate'
export type TaskGroup = { readonly id: GroupId; readonly label: string; readonly tasks: Task[] }

const GROUP_LABELS = {
  overdue: 'Overdue',
  today: 'Today',
  upcoming: 'Upcoming',
  noDate: 'No date',
} satisfies Record<GroupId, string>

const priorityRank = (t: Task) => PRIORITIES.length - PRIORITIES.indexOf(t.priority)

const byManualOrder = (a: Task, b: Task) =>
  a.sortOrder - b.sortOrder ||
  (a.dueDate ?? '').localeCompare(b.dueDate ?? '') ||
  priorityRank(a) - priorityRank(b) ||
  a.createdAt.localeCompare(b.createdAt)

const groupOf = (t: Task, todayKey: string): GroupId => {
  if (!t.dueDate) return 'noDate'
  const key = dueDayKey(t.dueDate)
  if (key < todayKey) return 'overdue'
  return key === todayKey ? 'today' : 'upcoming'
}

/** Groups in fixed order; empty groups omitted. */
export const groupTasks = (tasks: readonly Task[], today = new Date()): TaskGroup[] => {
  const todayKey = toDayKey(today)
  const buckets: Record<GroupId, Task[]> = { overdue: [], today: [], upcoming: [], noDate: [] }
  for (const t of tasks) buckets[groupOf(t, todayKey)].push(t)
  return (Object.keys(GROUP_LABELS) as GroupId[])
    .map((id) => ({ id, label: GROUP_LABELS[id], tasks: buckets[id].sort(byManualOrder) }))
    .filter((g) => g.tasks.length > 0)
}
