import { z } from 'zod'

// Data colors (user-chosen list colors), not theme tokens.
export const LIST_COLORS = ['#4772fa', '#e5484d', '#f5a524', '#30a46c', '#8e4ec6', '#12a594'] as const

export const sectionSchema = z.object({
  id: z.string(),
  name: z.string(),
})
export type Section = z.infer<typeof sectionSchema>

export const LIST_VIEW_TYPES = ['list', 'kanban', 'timeline'] as const
export const LIST_KINDS = ['task', 'note'] as const

export const listSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** Shown instead of the list glyph in the sidebar; null = default icon. */
  emoji: z.string().nullable().default(null),
  /** null = "no color". */
  color: z.string().nullable(),
  createdAt: z.string(),
  /** Display order = array order. Small per list, so it lives on the list doc. */
  sections: z.array(sectionSchema).default([]),
  /** Pinned lists sit under the smart views at the top of the sidebar. */
  pinned: z.boolean().default(false),
  /** Archived: out of the Lists section and smart views; listed under "Archived Lists". */
  archived: z.boolean().default(false),
  viewType: z.enum(LIST_VIEW_TYPES).default('list'),
  kind: z.enum(LIST_KINDS).default('task'),
  /** false = "Do not show": its tasks stay out of Today / Next 7 Days. */
  showInSmart: z.boolean().default(true),
})

export type TaskList = z.infer<typeof listSchema>
export type ListSettings = Pick<TaskList, 'name' | 'emoji' | 'color' | 'viewType' | 'kind' | 'showInSmart'>
export type ListPatch = Partial<Omit<TaskList, 'id' | 'createdAt'>>
