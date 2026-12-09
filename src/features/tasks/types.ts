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

export const taskSchema = z.object({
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
  createdAt: z.string(),
  updatedAt: z.string(),
})
export type Task = z.infer<typeof taskSchema>

export type TaskPatch = Partial<Omit<Task, 'id' | 'createdAt'>>

export type SmartView = 'inbox' | 'today' | 'week' | 'completed'
export type ViewKey = { kind: 'smart'; view: SmartView } | { kind: 'list'; listId: string }
