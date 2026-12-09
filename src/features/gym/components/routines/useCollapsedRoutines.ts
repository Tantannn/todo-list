import { useState } from 'react'
import { z } from 'zod'

const STORAGE_KEY = 'gym.collapsedRoutines'
const collapsedSchema = z.record(z.string(), z.boolean()).catch({})
type Collapsed = z.infer<typeof collapsedSchema>

const read = (): Collapsed => {
  try {
    return collapsedSchema.parse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}'))
  } catch {
    return {}
  }
}

/** Per-routine collapsed flag, remembered in localStorage (best effort). */
export const useCollapsedRoutines = () => {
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
    isCollapsed: (routineId: string) => collapsed[routineId] === true,
    setCollapsed: (routineId: string, value: boolean) => commit({ ...collapsed, [routineId]: value }),
  }
}
