import { isActive } from '../taskLogic'
import type { Task } from '../types'

const TAG_RE = /(^|\s)#([\p{L}\p{N}_-]+)/gu

export const normalizeTag = (raw: string): string =>
  raw.trim().replace(/^#+/, '').replace(/\s+/g, '-').toLowerCase()

/** "Buy milk #home #Errands" -> { title: 'Buy milk', tags: ['home', 'errands'] } */
export const parseTags = (text: string): { readonly title: string; readonly tags: string[] } => {
  const tags = new Set<string>()
  const title = text
    .replace(TAG_RE, (_, lead: string, tag: string) => {
      tags.add(normalizeTag(tag))
      return lead
    })
    .replace(/\s+/g, ' ')
    .trim()
  return { title, tags: [...tags] }
}

export type TagCount = { readonly tag: string; readonly count: number }

/** Tags across open tasks, most used first, then alphabetical. */
export const tagCounts = (tasks: readonly Task[]): TagCount[] => {
  const counts = new Map<string, number>()
  for (const t of tasks) {
    if (!isActive(t)) continue
    for (const tag of t.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  }
  return [...counts]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
}
