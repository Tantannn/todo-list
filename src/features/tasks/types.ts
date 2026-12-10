import { z } from 'zod'

export const PRIORITIES = ['none', 'low', 'medium', 'high'] as const
export const prioritySchema = z.enum(PRIORITIES)
export type Priority = z.infer<typeof prioritySchema>

/** Legacy embedded checklist item; migrated once into child tasks (see taskTree.ts). */
export const subtaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  isCompleted: z.boolean(),
})
export type Subtask = z.infer<typeof subtaskSchema>

export const commentSchema = z.object({
  id: z.string(),
  text: z.string(),
  createdAt: z.string(),
})
export type Comment = z.infer<typeof commentSchema>

export const TASK_STATUSES = ['open', 'completed', 'wontDo'] as const
export type TaskStatus = (typeof TASK_STATUSES)[number]

/** A note is an item without a checkbox, due date or repeat; it stays 'open'. */
export const TASK_KINDS = ['task', 'note'] as const
export type TaskKind = (typeof TASK_KINDS)[number]

const taskFields = z.object({
  id: z.string(),
  title: z.string(),
  kind: z.enum(TASK_KINDS).default('task'),
  notes: z.string().default(''),
  listId: z.string().nullable().default(null),
  /** Section within the list; null (or a deleted section's id) shows under "Not Sectioned". */
  sectionId: z.string().nullable().default(null),
  /** Subtasks are full tasks pointing at their parent; listId/sectionId follow the parent. */
  parentId: z.string().nullable().default(null),
  /** 'YYYY-MM-DD' (all-day) or full ISO datetime (timed). */
  dueDate: z.string().nullable().default(null),
  priority: prioritySchema.default('none'),
  status: z.enum(TASK_STATUSES).optional(),
  /** When status left 'open' (completed or won't do). */
  closedAt: z.string().nullable().optional(),
  /** Legacy (pre-status docs): read once to derive status/closedAt, never written. */
  isCompleted: z.boolean().optional(),
  completedAt: z.string().nullable().optional(),
  /** Pinned tasks sit above all groups. */
  pinned: z.boolean().default(false),
  /** Set = in Trash (soft delete); purged after TRASH_RETENTION_DAYS. Orthogonal to status. */
  deletedAt: z.string().nullable().default(null),
  /** RFC 5545 RRULE value without the "RRULE:" prefix, e.g. "FREQ=WEEKLY". */
  rrule: z.string().nullable().default(null),
  /** Legacy: emptied by the one-time migration to child tasks, never written otherwise. */
  subtasks: z.array(subtaskSchema).default([]),
  comments: z.array(commentSchema).default([]),
  tags: z.array(z.string()).default([]),
  /** Manual order within a group/list; fractional so a move writes one doc. */
  sortOrder: z.number().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

const legacyStatus = (isCompleted: boolean | undefined): TaskStatus => (isCompleted ? 'completed' : 'open')

// Old docs: no sortOrder -> derive from createdAt (same scale as Date.now()) for a stable order;
// no status -> derive from the legacy isCompleted/completedAt fields.
export const taskSchema = taskFields.transform(({ isCompleted, completedAt, status, closedAt, ...t }) => ({
  ...t,
  status: status ?? legacyStatus(isCompleted),
  closedAt: closedAt ?? completedAt ?? null,
  sortOrder: t.sortOrder ?? (Date.parse(t.createdAt) || 0),
}))
export type Task = z.output<typeof taskSchema>

export type TaskPatch = Partial<Omit<Task, 'id' | 'createdAt'>>

export const SMART_VIEWS = ['inbox', 'today', 'week', 'completed', 'wontDo', 'trash'] as const
export type SmartView = (typeof SMART_VIEWS)[number]
export type ViewKey =
  | { kind: 'smart'; view: SmartView }
  | { kind: 'list'; listId: string }
  | { kind: 'tag'; tag: string }
