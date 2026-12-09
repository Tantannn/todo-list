import { z } from 'zod'

// Data colors (user-chosen list colors), not theme tokens.
export const LIST_COLORS = ['#4772fa', '#e5484d', '#f5a524', '#30a46c', '#8e4ec6', '#12a594'] as const

export const listSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string(),
  createdAt: z.string(),
})

export type TaskList = z.infer<typeof listSchema>
