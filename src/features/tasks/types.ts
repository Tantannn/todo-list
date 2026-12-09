import { z } from 'zod'

export const PRIORITIES = ['none', 'low', 'medium', 'high'] as const
export const prioritySchema = z.enum(PRIORITIES)
export type Priority = z.infer<typeof prioritySchema>

export const subtaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  isCompleted: z.boolean(),
})
export type Subtask = z.infer<typeof subtaskSchema>

const taskFields = z.object({
  id: z.string(),
  title: z.string(),
  notes: z.string().default(''),
  listId: z.string().nullable().default(null),
  /** 'YYYY-MM-DD' (all-day) or full ISO datetime (timed). */
  dueDate: z.string().nullable().default(null),
  priority: prioritySchema.default('none'),
  isCompleted: z.boolean().default(false),
  completedAt: z.string().nullable().default(null),
  /** RFC 5545 RRULE value without the "RRULE:" prefix, e.g. "FREQ=WEEKLY". */
  rrule: z.string().nullable().default(null),
  subtasks: z.array(subtaskSchema).default([]),
  tags: z.array(z.string()).default([]),
  /** Manual order within a group/list; fractional so a move writes one doc. */
  sortOrder: z.number().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

// Old docs have no sortOrder: derive it from createdAt so they keep a stable, distinct order
// on the same scale new tasks use (Date.now()).
export const taskSchema = taskFields.transform((t) => ({
  ...t,
  sortOrder: t.sortOrder ?? (Date.parse(t.createdAt) || 0),
}))
export type Task = z.output<typeof taskSchema>

export type TaskPatch = Partial<Omit<Task, 'id' | 'createdAt'>>

export type SmartView = 'inbox' | 'today' | 'week' | 'completed'
export type ViewKey =
  | { kind: 'smart'; view: SmartView }
  | { kind: 'list'; listId: string }
  | { kind: 'tag'; tag: string }
