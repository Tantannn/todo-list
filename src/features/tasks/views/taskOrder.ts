import type { Task } from '../types'

type Ordered = readonly Pick<Task, 'id' | 'sortOrder'>[]

/** Below this gap, a midpoint loses precision and the group must be re-spaced. */
export const MIN_SORT_GAP = 1e-6
const RESPACE_STEP = 1024

export type SortOrderWrite = { readonly id: string; readonly sortOrder: number }

export type MoveResult =
  | { readonly kind: 'noop' }
  | { readonly kind: 'single'; readonly sortOrder: number }
  /** Neighbours too close: rewrite the whole group, evenly spaced, in the new order. */
  | { readonly kind: 'respace'; readonly writes: readonly SortOrderWrite[] }

/** Evenly spaced sortOrders for `ordered`, starting at the first item's current value. */
export const respace = (ordered: Ordered): SortOrderWrite[] => {
  const start = Math.floor(ordered[0]?.sortOrder ?? 0)
  return ordered.map((t, i) => ({ id: t.id, sortOrder: start + i * RESPACE_STEP }))
}

/**
 * Move `id` into insertion slot `slot` (0..n, slots counted in `ordered` before removal).
 * Normally only the moved task is rewritten.
 */
export const sortOrderForMove = (ordered: Ordered, id: string, slot: number): MoveResult => {
  const from = ordered.findIndex((t) => t.id === id)
  if (from === -1 || slot === from || slot === from + 1) return { kind: 'noop' }
  const rest = ordered.filter((t) => t.id !== id)
  const at = Math.max(0, Math.min(rest.length, slot > from ? slot - 1 : slot))
  const prev = rest[at - 1]
  const next = rest[at]
  if (!prev && !next) return { kind: 'noop' }
  if (!prev) return { kind: 'single', sortOrder: next.sortOrder - 1 }
  if (!next) return { kind: 'single', sortOrder: prev.sortOrder + 1 }
  if (next.sortOrder - prev.sortOrder < MIN_SORT_GAP) {
    return { kind: 'respace', writes: respace([...rest.slice(0, at), ordered[from], ...rest.slice(at)]) }
  }
  return { kind: 'single', sortOrder: (prev.sortOrder + next.sortOrder) / 2 }
}

/** Alt+ArrowUp/Down: slot one above / one below the task's current index. */
export const keyboardSlot = (ordered: readonly Pick<Task, 'id'>[], id: string, dir: -1 | 1): number => {
  const from = ordered.findIndex((t) => t.id === id)
  const target = dir === -1 ? from - 1 : from + 2
  return target < 0 || target > ordered.length ? from : target
}

/** dnd-kit reports the target index after removal; convert to a pre-removal insertion slot. */
export const slotFromDrop = (from: number, to: number): number => (to > from ? to + 1 : to)
