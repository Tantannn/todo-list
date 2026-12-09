import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  setDoc,
  updateDoc,
  writeBatch,
  type QuerySnapshot,
} from 'firebase/firestore'
import { db } from '@/core/firebase'
import { taskSchema, type Priority, type Subtask, type Task, type TaskPatch } from './types'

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
  readonly listId: string | null
  readonly dueDate?: string | null
  readonly priority?: Priority
  readonly rrule?: string | null
  readonly tags?: readonly string[]
  readonly notes?: string
  readonly subtasks?: readonly Subtask[]
  /** Defaults to Date.now(), which puts new tasks at the end of their group. */
  readonly sortOrder?: number
}

// Writes are fire-and-forget: the snapshot listener reflects them instantly, even offline.
export const createTask = (uid: string, input: NewTask): string => {
  const ref = doc(tasksCol(uid))
  const now = new Date().toISOString()
  const task: Task = {
    id: ref.id,
    title: input.title,
    notes: input.notes ?? '',
    listId: input.listId,
    dueDate: input.dueDate ?? null,
    priority: input.priority ?? 'none',
    isCompleted: false,
    completedAt: null,
    rrule: input.rrule ?? null,
    subtasks: [...(input.subtasks ?? [])],
    tags: [...(input.tags ?? [])],
    sortOrder: input.sortOrder ?? Date.now(),
    createdAt: now,
    updatedAt: now,
  }
  setDoc(ref, task).catch(logWriteError)
  return ref.id
}

/** Copy placed right after the original; subtasks get fresh ids. */
export const duplicateTask = (uid: string, task: Task): string =>
  createTask(uid, {
    title: task.title,
    listId: task.listId,
    dueDate: task.dueDate,
    priority: task.priority,
    rrule: task.rrule,
    tags: task.tags,
    notes: task.notes,
    subtasks: task.subtasks.map((s) => ({ ...s, id: crypto.randomUUID() })),
    sortOrder: task.sortOrder + 0.5,
  })

export const updateTask = (uid: string, id: string, patch: TaskPatch) => {
  updateDoc(doc(tasksCol(uid), id), { updatedAt: new Date().toISOString(), ...patch }).catch(
    logWriteError,
  )
}

/** Atomic append: safe even if the task's subtasks changed while an AI request was in flight. */
export const appendSubtasks = (uid: string, id: string, titles: readonly string[]) => {
  const subtasks: Subtask[] = titles.map((title) => ({ id: crypto.randomUUID(), title, isCompleted: false }))
  updateDoc(doc(tasksCol(uid), id), {
    subtasks: arrayUnion(...subtasks),
    updatedAt: new Date().toISOString(),
  }).catch(logWriteError)
}

export const moveTasksToInbox =(uid: string, tasks: readonly Task[], listId: string) => {
  const batch = writeBatch(db)
  const now = new Date().toISOString()
  for (const t of tasks) {
    if (t.listId === listId) batch.update(doc(tasksCol(uid), t.id), { listId: null, updatedAt: now })
  }
  batch.commit().catch(logWriteError)
}

export const deleteTask =(uid: string, id: string) => {
  deleteDoc(doc(tasksCol(uid), id)).catch(logWriteError)
}

/** Re-spaced sortOrders for one group, written atomically. */
export const writeSortOrders = (uid: string, writes: readonly { readonly id: string; readonly sortOrder: number }[]) => {
  const batch = writeBatch(db)
  const now = new Date().toISOString()
  for (const w of writes) batch.update(doc(tasksCol(uid), w.id), { sortOrder: w.sortOrder, updatedAt: now })
  batch.commit().catch(logWriteError)
}
