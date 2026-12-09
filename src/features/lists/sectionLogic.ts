import type { Section } from './types'

/** Insert at `index` (clamped); 0 = first, right below "Not Sectioned". */
export const insertSection = (sections: readonly Section[], section: Section, index: number): Section[] => {
  const at = Math.max(0, Math.min(sections.length, index))
  return [...sections.slice(0, at), section, ...sections.slice(at)]
}

export const renameSection = (sections: readonly Section[], id: string, name: string): Section[] =>
  sections.map((s) => (s.id === id ? { ...s, name } : s))

export const removeSection = (sections: readonly Section[], id: string): Section[] =>
  sections.filter((s) => s.id !== id)

/** Drag-and-drop: moves `activeId` to where `overId` sits. Unknown ids leave the order unchanged. */
export const reorderSections = (sections: readonly Section[], activeId: string, overId: string): Section[] => {
  const from = sections.findIndex((s) => s.id === activeId)
  const to = sections.findIndex((s) => s.id === overId)
  if (from < 0 || to < 0) return [...sections]
  const next = [...sections]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}
