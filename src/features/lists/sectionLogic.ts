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
