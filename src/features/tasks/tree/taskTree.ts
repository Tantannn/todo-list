import type { Task } from '../types'

const byOrder = (a: Task, b: Task) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt)

/** parentId -> direct children in manual order. */
export type ChildIndex = ReadonlyMap<string, readonly Task[]>

export const indexChildren = (tasks: readonly Task[]): ChildIndex => {
  const index = new Map<string, Task[]>()
  for (const t of tasks) {
    if (t.parentId === null) continue
    const siblings = index.get(t.parentId)
    if (siblings) siblings.push(t)
    else index.set(t.parentId, [t])
  }
  for (const siblings of index.values()) siblings.sort(byOrder)
  return index
}

/** Top-level rows of a view: tasks whose parent isn't shown in it (orphans surface on their own). */
export const rootsOf = (tasks: readonly Task[]): Task[] => {
  const shown = new Set(tasks.map((t) => t.id))
  return tasks.filter((t) => t.parentId === null || !shown.has(t.parentId))
}

/** All descendants (any depth), cycle-safe. */
export const descendantIds = (tasks: readonly Task[], id: string): string[] => {
  const index = indexChildren(tasks)
  const seen = new Set<string>([id])
  const stack = [id]
  const out: string[] = []
  while (stack.length > 0) {
    for (const child of index.get(stack.pop() as string) ?? []) {
      if (seen.has(child.id)) continue
      seen.add(child.id)
      out.push(child.id)
      stack.push(child.id)
    }
  }
  return out
}

/** Parent chain from the root down to (not including) the task. */
export const ancestorsOf = (tasks: readonly Task[], task: Task): Task[] => {
  const byId = new Map(tasks.map((t) => [t.id, t]))
  const chain: Task[] = []
  const seen = new Set([task.id])
  let parent = task.parentId ? byId.get(task.parentId) : undefined
  while (parent && !seen.has(parent.id)) {
    chain.unshift(parent)
    seen.add(parent.id)
    parent = parent.parentId ? byId.get(parent.parentId) : undefined
  }
  return chain
}

export type ChildDoc = {
  /** Deterministic (`parent_subtask`), so two devices migrating at once write the same docs. */
  readonly id: string
  readonly parent: Task
  readonly title: string
  readonly completed: boolean
  readonly sortOrder: number
}

/** Legacy embedded subtasks -> child task docs to create; their parents then get `subtasks: []`. */
export const legacySubtaskMigration = (tasks: readonly Task[]): { creates: ChildDoc[]; parentIds: string[] } => {
  const parents = tasks.filter((t) => t.subtasks.length > 0)
  return {
    creates: parents.flatMap((parent) =>
      parent.subtasks.map((s, i) => ({
        id: `${parent.id}_${s.id}`,
        parent,
        title: s.title,
        completed: s.isCompleted,
        sortOrder: i + 1,
      })),
    ),
    parentIds: parents.map((p) => p.id),
  }
}
