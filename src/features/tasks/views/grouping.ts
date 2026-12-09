import { addDays, toDayKey } from '@/core/dates'
import type { Section, TaskList } from '@/features/lists'
import { groupTasks, type GroupId } from '../taskLogic'
import { rootsOf } from '../tree/taskTree'
import type { Task, ViewKey } from '../types'

/** How a view splits its tasks: flat (Completed), by due date (smart/tag views), or by list section. */
export type GroupLayout =
  | { readonly kind: 'flat' }
  | { readonly kind: 'date' }
  | { readonly kind: 'sections'; readonly list: TaskList }

export type GroupSource =
  | { readonly kind: 'flat' }
  /** Pinned tasks, above everything, no header. */
  | { readonly kind: 'pinned' }
  | { readonly kind: 'date'; readonly bucket: GroupId }
  /** section null = "Not Sectioned". */
  | { readonly kind: 'section'; readonly section: Section | null }
  /** "Show Completed": closed tasks of the view, at the bottom. */
  | { readonly kind: 'completed' }

export type DisplayGroup = {
  readonly id: string
  readonly label: string
  readonly tasks: Task[]
  readonly source: GroupSource
}

export const NOT_SECTIONED_ID = 'notSectioned'

const byOrder = (a: Task, b: Task) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt)

/** "Not Sectioned" first, then sections in list order. Empty sections still show (TickTick-style). */
export const groupBySection = (tasks: readonly Task[], sections: readonly Section[]): DisplayGroup[] => {
  const known = new Set(sections.map((s) => s.id))
  const inSection = (id: string | null) => tasks.filter((t) => (t.sectionId !== null && known.has(t.sectionId) ? t.sectionId : null) === id)
  return [
    { id: NOT_SECTIONED_ID, label: 'Not Sectioned', tasks: inSection(null).sort(byOrder), source: { kind: 'section', section: null } },
    ...sections.map((s) => ({
      id: s.id,
      label: s.name,
      tasks: inSection(s.id).sort(byOrder),
      source: { kind: 'section', section: s } as const,
    })),
  ]
}

const groupUnpinned = (tasks: readonly Task[], layout: GroupLayout, today: Date): DisplayGroup[] => {
  switch (layout.kind) {
    case 'flat':
      return [{ id: 'all', label: '', tasks: [...tasks], source: { kind: 'flat' } }]
    case 'date':
      return groupTasks(tasks, today).map((g) => ({ ...g, source: { kind: 'date', bucket: g.id } }))
    case 'sections':
      return groupBySection(tasks, layout.list.sections)
  }
}

/**
 * Pinned tasks first (not in a flat list like Completed/Trash), then the layout's groups, then
 * `completed` if given. Only top-level rows: subtasks render nested under their parent.
 */
export const buildGroups = (
  tasks: readonly Task[],
  layout: GroupLayout,
  completed: readonly Task[] = [],
  today = new Date(),
): DisplayGroup[] => {
  const roots = rootsOf(tasks)
  if (layout.kind === 'flat') return groupUnpinned(roots, layout, today)
  const pinned = roots.filter((t) => t.pinned).sort(byOrder)
  const rest = groupUnpinned(
    roots.filter((t) => !t.pinned),
    layout,
    today,
  )
  const done = rootsOf(completed)
  return [
    ...(pinned.length > 0 ? [{ id: 'pinned', label: '', tasks: pinned, source: { kind: 'pinned' } } as const] : []),
    ...rest,
    ...(done.length > 0 ? [{ id: 'completed', label: 'Completed', tasks: done, source: { kind: 'completed' } } as const] : []),
  ]
}

export type TaskDefaults = {
  readonly listId: string | null
  readonly sectionId: string | null
  readonly dueDate: string | null
  readonly tags: readonly string[]
}

/** New tasks inherit context from the current view (list, tag, or today's date). */
export const viewDefaults = (view: ViewKey, today = new Date()): TaskDefaults => {
  const none = { listId: null, sectionId: null, dueDate: null, tags: [] }
  switch (view.kind) {
    case 'list':
      return { ...none, listId: view.listId }
    case 'tag':
      return { ...none, tags: [view.tag] }
    case 'smart':
      return view.view === 'today' || view.view === 'week' ? { ...none, dueDate: toDayKey(today) } : none
  }
}

const BUCKET_DUE_IN_DAYS = { overdue: null, today: 0, upcoming: 1, noDate: null } satisfies Record<GroupId, number | null>

/** Defaults for the header "+" of a group, or null when you can't add there (Overdue, Completed). */
export const groupDefaults = (view: ViewKey, source: GroupSource, today = new Date()): TaskDefaults | null => {
  const base = viewDefaults(view, today)
  switch (source.kind) {
    case 'flat':
    case 'pinned':
    case 'completed':
      return null
    case 'section':
      return { ...base, sectionId: source.section?.id ?? null }
    case 'date': {
      if (source.bucket === 'overdue') return null
      const days = BUCKET_DUE_IN_DAYS[source.bucket]
      return { ...base, dueDate: days === null ? null : toDayKey(addDays(today, days)) }
    }
  }
}
