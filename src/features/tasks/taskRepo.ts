import {
  arrayUnion,
  collection,
  doc,
  setDoc,
  updateDoc,
  writeBatch,
  type QuerySnapshot,
} from 'firebase/firestore'
import { db } from '@/core/firebase'
import { completionPatch } from './taskLogic'
import { descendantIds, type ChildDoc } from './tree/taskTree'
import { taskSchema, type Comment, type Priority, type Task, type TaskKind, type TaskPatch } from './types'

const tasksCol = (uid: string) => collection(db, 'users', uid, 'tasks')

// Personal-scale data: one listener on the whole collection, filtered client-side per view.
export const tasksQuery = tasksCol

export const mapTasks = (snap: QuerySnapshot): Task[] =>
  snap.docs.flatMap((d) => {
    const parsed = taskSchema.safeParse({ ...d.data(), id: d.id })
    if (!parsed.success) console.warn('[tasks] skipping malformed doc', d.id, parsed.error)
    return parsed.success ? [parsed.data] : []
  })

const logWriteError = (err: unknown) => console.error('[tasks] write failed', err)

export type NewTask = {
  readonly title: string
  readonly kind?: TaskKind
  readonly listId: string | null
  readonly sectionId?: string | null
  readonly dueDate?: string | null
  readonly priority?: Priority
  readonly rrule?: string | null
  readonly tags?: readonly string[]
  readonly notes?: string
  readonly parentId?: string | null
  /** Defaults to Date.now(), which puts new tasks at the end of their group. */
  readonly sortOrder?: number
}

// Writes are fire-and-forget: the snapshot listener reflects them instantly, even offline.
export const createTask = (uid: string, input: NewTask): string => {
  const ref = doc(tasksCol(uid))
  const now = new Date().toISOString()
  // Notes never carry a date or repeat, even if quick-add parsed one.
  const isNote = input.kind === 'note'
  const task: Task = {
    id: ref.id,
    title: input.title,
    kind: input.kind ?? 'task',
    notes: input.notes ?? '',
    listId: input.listId,
    sectionId: input.sectionId ?? null,
    parentId: input.parentId ?? null,
    dueDate: isNote ? null : (input.dueDate ?? null),
    priority: input.priority ?? 'none',
    status: 'open',
    closedAt: null,
    pinned: false,
    deletedAt: null,
    rrule: isNote ? null : (input.rrule ?? null),
    subtasks: [],
    comments: [],
    tags: [...(input.tags ?? [])],
    sortOrder: input.sortOrder ?? Date.now(),
    createdAt: now,
    updatedAt: now,
  }
  setDoc(ref, task).catch(logWriteError)
  return ref.id
}

/** Copy placed right after the original (its subtasks are not copied). */
export const duplicateTask = (uid: string, task: Task): string =>
  createTask(uid, {
    title: task.title,
    kind: task.kind,
    listId: task.listId,
    sectionId: task.sectionId,
    parentId: task.parentId,
    dueDate: task.dueDate,
    priority: task.priority,
    rrule: task.rrule,
    tags: task.tags,
    notes: task.notes,
    sortOrder: task.sortOrder + 0.5,
  })

export const updateTask = (uid: string, id: string, patch: TaskPatch) => {
  updateDoc(doc(tasksCol(uid), id), { updatedAt: new Date().toISOString(), ...patch }).catch(
    logWriteError,
  )
}

/** New subtasks at the end of the parent's children; they live where the parent lives. */
export const createChildTasks = (uid: string, parent: Task, titles: readonly string[], afterOrder = 0) =>
  titles.map((title, i) =>
    createTask(uid, {
      title,
      parentId: parent.id,
      listId: parent.listId,
      sectionId: parent.sectionId,
      sortOrder: afterOrder + i + 1,
    }),
  )

/** Check/uncheck. A recurring task that rolls forward also reopens its completed subtasks. */
export const toggleTask = (uid: string, tasks: readonly Task[], task: Task) => {
  const patch = completionPatch(task)
  const rolled = task.status === 'open' && patch.status === undefined
  const subtree = new Set(rolled ? descendantIds(tasks, task.id) : [])
  const reopen = tasks.filter((t) => t.status === 'completed' && subtree.has(t.id))
  if (reopen.length === 0) return updateTask(uid, task.id, patch)
  const batch = writeBatch(db)
  batch.update(doc(tasksCol(uid), task.id), { updatedAt: new Date().toISOString(), ...patch })
  for (const t of reopen) batch.update(doc(tasksCol(uid), t.id), { status: 'open', closedAt: null, updatedAt: patch.updatedAt })
  batch.commit().catch(logWriteError)
}

export type Placement = { readonly listId: string | null; readonly sectionId: string | null }

/** Moving a task takes its subtree along; a moved subtask leaves its parent and becomes top-level. */
export const moveTaskTree = (uid: string, tasks: readonly Task[], id: string, to: Placement) => {
  const batch = writeBatch(db)
  const now = new Date().toISOString()
  batch.update(doc(tasksCol(uid), id), { ...to, parentId: null, updatedAt: now })
  for (const t of descendantIds(tasks, id)) batch.update(doc(tasksCol(uid), t), { ...to, updatedAt: now })
  batch.commit().catch(logWriteError)
}

/** Trashing a task trashes its subtree; restore is per task (orphans show at top level). */
export const trashTaskTree = (uid: string, tasks: readonly Task[], id: string) => {
  const batch = writeBatch(db)
  const now = new Date().toISOString()
  for (const t of [id, ...descendantIds(tasks, id)]) batch.update(doc(tasksCol(uid), t), { deletedAt: now, updatedAt: now })
  batch.commit().catch(logWriteError)
}

export const addComment = (uid: string, id: string, text: string) => {
  const comment: Comment = { id: crypto.randomUUID(), text, createdAt: new Date().toISOString() }
  updateDoc(doc(tasksCol(uid), id), { comments: arrayUnion(comment), updatedAt: comment.createdAt }).catch(logWriteError)
}

/** One-time: legacy embedded subtasks become child task docs (idempotent ids, one batch per parent). */
export const writeSubtaskMigration = (uid: string, creates: readonly ChildDoc[], parentIds: readonly string[]) => {
  const now = new Date().toISOString()
  for (const parentId of parentIds) {
    const batch = writeBatch(db)
    for (const c of creates.filter((x) => x.parent.id === parentId)) {
      const child: Task = {
        id: c.id,
        title: c.title,
        kind: 'task',
        notes: '',
        listId: c.parent.listId,
        sectionId: c.parent.sectionId,
        parentId,
        dueDate: null,
        priority: 'none',
        status: c.completed ? 'completed' : 'open',
        closedAt: c.completed ? now : null,
        pinned: false,
        deletedAt: c.parent.deletedAt,
        rrule: null,
        subtasks: [],
        comments: [],
        tags: [],
        sortOrder: c.sortOrder,
        createdAt: now,
        updatedAt: now,
      }
      batch.set(doc(tasksCol(uid), c.id), child)
    }
    batch.update(doc(tasksCol(uid), parentId), { subtasks: [], updatedAt: now })
    batch.commit().catch(logWriteError)
  }
}

/**
 * Deleted list: its tasks go to Trash. listId/sectionId are cleared so Restore lands them in Inbox
 * (the list no longer exists). Already-trashed tasks keep their deletedAt. Batches cap at 500 writes.
 */
export const trashListTasks = (uid: string, tasks: readonly Task[], listId: string) => {
  const now = new Date().toISOString()
  const inList = tasks.filter((t) => t.listId === listId)
  for (let i = 0; i < inList.length; i += 500) {
    const batch = writeBatch(db)
    for (const t of inList.slice(i, i + 500)) {
      batch.update(doc(tasksCol(uid), t.id), {
        listId: null,
        sectionId: null,
        deletedAt: t.deletedAt ?? now,
        updatedAt: now,
      })
    }
    batch.commit().catch(logWriteError)
  }
}

/** Deleted section: its tasks fall back to "Not Sectioned". */
export const clearSection = (uid: string, tasks: readonly Task[], sectionId: string) => {
  const batch = writeBatch(db)
  const now = new Date().toISOString()
  for (const t of tasks) {
    if (t.sectionId === sectionId) batch.update(doc(tasksCol(uid), t.id), { sectionId: null, updatedAt: now })
  }
  batch.commit().catch(logWriteError)
}

/** Soft delete: shows in Trash until restored or purged. */
export const trashTask = (uid: string, id: string) => updateTask(uid, id, { deletedAt: new Date().toISOString() })

export const restoreTask = (uid: string, id: string) => updateTask(uid, id, { deletedAt: null })

/** Permanent delete (Trash: delete forever, empty, 30-day purge). Batches cap at 500 writes. */
export const purgeTasks = (uid: string, ids: readonly string[]) => {
  for (let i = 0; i < ids.length; i += 500) {
    const batch = writeBatch(db)
    for (const id of ids.slice(i, i + 500)) batch.delete(doc(tasksCol(uid), id))
    batch.commit().catch(logWriteError)
  }
}

/** A section moved to another list takes its tasks along (sectionId stays the same). */
export const moveSectionTasks = (uid: string, tasks: readonly Task[], sectionId: string, listId: string) => {
  const batch = writeBatch(db)
  const now = new Date().toISOString()
  for (const t of tasks) {
    if (t.sectionId === sectionId) batch.update(doc(tasksCol(uid), t.id), { listId, updatedAt: now })
  }
  batch.commit().catch(logWriteError)
}

/**
 * "Duplicate list": copies the list's open tasks (subtasks keep their tree) into `toListId`.
 * `sectionMap` maps old section ids to the copy's new ones.
 */
export const copyListTasks = (
  uid: string,
  tasks: readonly Task[],
  fromListId: string,
  toListId: string,
  sectionMap: ReadonlyMap<string, string>,
) => {
  const source = tasks.filter((t) => t.listId === fromListId && t.deletedAt === null && t.status === 'open')
  const newIds = new Map(source.map((t) => [t.id, doc(tasksCol(uid)).id]))
  const now = new Date().toISOString()
  for (let i = 0; i < source.length; i += 500) {
    const batch = writeBatch(db)
    for (const t of source.slice(i, i + 500)) {
      const id = newIds.get(t.id) as string
      const copy: Task = {
        ...t,
        id,
        listId: toListId,
        sectionId: t.sectionId ? (sectionMap.get(t.sectionId) ?? null) : null,
        // A parent that wasn't copied (closed/trashed) leaves the copy top-level.
        parentId: t.parentId ? (newIds.get(t.parentId) ?? null) : null,
        comments: [],
        createdAt: now,
        updatedAt: now,
      }
      batch.set(doc(tasksCol(uid), id), copy)
    }
    batch.commit().catch(logWriteError)
  }
}

/** Re-spaced sortOrders for one group, written atomically. */
export const writeSortOrders = (uid: string, writes: readonly { readonly id: string; readonly sortOrder: number }[]) => {
  const batch = writeBatch(db)
  const now = new Date().toISOString()
  for (const w of writes) batch.update(doc(tasksCol(uid), w.id), { sortOrder: w.sortOrder, updatedAt: now })
  batch.commit().catch(logWriteError)
}
