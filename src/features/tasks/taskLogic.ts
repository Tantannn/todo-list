import { addDays, dueDayKey, fromInputs, toDayKey, toTimeInput } from '@/core/dates'
import { nextOccurrence } from './recurrence'
import { PRIORITIES, type SmartView, type Task, type TaskPatch, type ViewKey } from './types'

export const TRASH_RETENTION_DAYS = 30

/** Not trashed. */
export const isLive = (t: Task): boolean => t.deletedAt === null
/** Live and still to do: what views, counts, tags and reminders care about. */
export const isActive = (t: Task): boolean => isLive(t) && t.status === 'open'

/** Recurring tasks roll forward to the next due date instead of completing (TickTick-style). */
export const completionPatch = (task: Task, now = new Date()): TaskPatch => {
  const stamp = now.toISOString()
  if (task.status !== 'open') return { status: 'open', closedAt: null, updatedAt: stamp }
  const next = task.rrule ? nextOccurrence(task.rrule, task.dueDate, now) : null
  if (next) return { dueDate: next, updatedAt: stamp }
  return { status: 'completed', closedAt: stamp, updatedAt: stamp }
}

/** Won't do: a recurring task skips this occurrence; otherwise it closes as 'wontDo'. */
export const wontDoPatch = (task: Task, now = new Date()): TaskPatch => {
  const next = task.rrule ? nextOccurrence(task.rrule, task.dueDate, now) : null
  const stamp = now.toISOString()
  return next ? { dueDate: next, updatedAt: stamp } : { status: 'wontDo', closedAt: stamp, updatedAt: stamp }
}

/** Trashed longer than the retention window: delete for good. */
export const expiredTrash = (tasks: readonly Task[], now = new Date()): string[] => {
  const cutoff = addDays(now, -TRASH_RETENTION_DAYS).toISOString()
  return tasks.filter((t) => t.deletedAt !== null && t.deletedAt < cutoff).map((t) => t.id)
}

const newestFirst = (a: string | null, b: string | null) => (b ?? '').localeCompare(a ?? '')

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

export type ViewScope = {
  readonly today?: Date
  /** Lists whose tasks Today / Next 7 Days skip (archived or "Do not show"). */
  readonly hiddenLists?: ReadonlySet<string>
}

/** Which tasks an open (to-do) view covers, regardless of status. */
const inScope = (t: Task, view: ViewKey, { today = new Date(), hiddenLists }: ViewScope): boolean => {
  switch (view.kind) {
    case 'list':
      return t.listId === view.listId
    case 'tag':
      return t.tags.includes(view.tag)
    case 'smart':
      if (t.listId !== null && hiddenLists?.has(t.listId) && (view.view === 'today' || view.view === 'week')) return false
      return inSmartScope(t, view.view, today)
  }
}

/** Closed views (Completed / Won't Do / Trash) have no "scope": they select by status instead. */
const inSmartScope = (t: Task, view: SmartView, today: Date): boolean => {
  switch (view) {
    case 'completed':
    case 'wontDo':
    case 'trash':
      return false
    case 'inbox':
      return t.listId === null
    case 'today':
      return t.dueDate !== null && dueDayKey(t.dueDate) <= toDayKey(today)
    case 'week':
      return t.dueDate !== null && dueDayKey(t.dueDate) <= toDayKey(addDays(today, 7))
  }
}

const isClosedView = (view: ViewKey) =>
  view.kind === 'smart' && (view.view === 'completed' || view.view === 'wontDo' || view.view === 'trash')

export const filterForView = (tasks: readonly Task[], view: ViewKey, scope: ViewScope = {}): Task[] => {
  if (view.kind !== 'smart' || !isClosedView(view)) return tasks.filter((t) => isActive(t) && inScope(t, view, scope))
  switch (view.view) {
    case 'trash':
      return tasks.filter((t) => !isLive(t)).sort((a, b) => newestFirst(a.deletedAt, b.deletedAt))
    default:
      return tasks
        .filter((t) => isLive(t) && t.status === (view.view === 'completed' ? 'completed' : 'wontDo'))
        .sort((a, b) => newestFirst(a.closedAt, b.closedAt))
  }
}

/** "Show Completed" in an open view: its completed tasks, newest first. Empty for closed views. */
export const completedInView = (tasks: readonly Task[], view: ViewKey, scope: ViewScope = {}): Task[] =>
  isClosedView(view)
    ? []
    : tasks
        .filter((t) => isLive(t) && t.status === 'completed' && inScope(t, view, scope))
        .sort((a, b) => newestFirst(a.closedAt, b.closedAt))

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

/**
 * Only an open, top-level task with no live subtasks can become a note (notes have no checklist).
 * A note can always become a task again.
 */
export const canConvert = (task: Task, hasLiveChildren: boolean): boolean =>
  task.kind === 'note' || (task.status === 'open' && task.parentId === null && !hasLiveChildren && isLive(task))

/** Becoming a note drops the date and repeat, so Today, Calendar and reminders stop showing it. */
export const convertPatch = (task: Task, now = new Date()): TaskPatch =>
  task.kind === 'note'
    ? { kind: 'task', updatedAt: now.toISOString() }
    : { kind: 'note', dueDate: null, rrule: null, updatedAt: now.toISOString() }
