import { useState } from 'react'
import { z } from 'zod'

const STORAGE_KEY = 'tasks.collapsedGroups'
const collapsedSchema = z.record(z.string(), z.boolean()).catch({})
type Collapsed = z.infer<typeof collapsedSchema>

const read = (): Collapsed => {
  try {
    return collapsedSchema.parse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}'))
  } catch {
    return {}
  }
}

/** Per-group collapsed flag, remembered in localStorage (best effort). */
export const useCollapsedGroups = () => {
  const [collapsed, setCollapsed] = useState(read)

  const commit = (next: Collapsed) => {
    setCollapsed(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Storage unavailable (private mode / WebView quirks): keep in-memory state only.
    }
  }

  return {
    isCollapsed: (groupId: string) => collapsed[groupId] === true,
    toggle: (groupId: string) => commit({ ...collapsed, [groupId]: !collapsed[groupId] }),
  }
}
