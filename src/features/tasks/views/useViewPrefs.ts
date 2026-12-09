import { useState } from 'react'
import { z } from 'zod'

const STORAGE_KEY = 'tasks.viewPrefs'
const prefsSchema = z
  .object({
    showCompleted: z.boolean().default(false),
    /** Notes preview under each row. */
    showDetails: z.boolean().default(false),
  })
  .catch({ showCompleted: false, showDetails: false })
export type ViewPrefs = z.infer<typeof prefsSchema>

const read = (): ViewPrefs => {
  try {
    return prefsSchema.parse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}'))
  } catch {
    return prefsSchema.parse({})
  }
}

/** Header "⋯" toggles, remembered per device (best effort), shared by all task views. */
export const useViewPrefs = () => {
  const [prefs, setPrefs] = useState(read)

  const toggle = (key: keyof ViewPrefs) => {
    const next = { ...prefs, [key]: !prefs[key] }
    setPrefs(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Storage unavailable (private mode / WebView quirks): keep in-memory state only.
    }
  }

  return { prefs, toggle }
}
