import type { TaskList } from './types'

/** Sidebar buckets: pinned (top, under smart views), regular, archived. Archived wins over pinned. */
export const sidebarLists = (lists: readonly TaskList[]) => ({
  pinned: lists.filter((l) => l.pinned && !l.archived),
  regular: lists.filter((l) => !l.pinned && !l.archived),
  archived: lists.filter((l) => l.archived),
})

/** Lists whose tasks Today / Next 7 Days skip: "Do not show" or archived. */
export const listsHiddenFromSmart = (lists: readonly TaskList[]): ReadonlySet<string> =>
  new Set(lists.filter((l) => l.archived || !l.showInSmart).map((l) => l.id))
