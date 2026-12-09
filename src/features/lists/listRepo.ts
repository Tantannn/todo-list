import {
  collection,
  deleteDoc,
  doc,
  orderBy,
  query,
  setDoc,
  updateDoc,
  type QuerySnapshot,
} from 'firebase/firestore'
import { db } from '@/core/firebase'
import { listSchema, type ListPatch, type ListSettings, type Section, type TaskList } from './types'

const listsCol = (uid: string) => collection(db, 'users', uid, 'lists')

export const listsQuery = (uid: string) => query(listsCol(uid), orderBy('createdAt'))

export const mapLists = (snap: QuerySnapshot): TaskList[] =>
  snap.docs.flatMap((d) => {
    const parsed = listSchema.safeParse({ ...d.data(), id: d.id })
    if (!parsed.success) console.warn('[lists] skipping malformed doc', d.id, parsed.error)
    return parsed.success ? [parsed.data] : []
  })

const logWriteError = (err: unknown) => console.error('[lists] write failed', err)

// Writes are not awaited: offline they resolve only after reaching the server.
export type NewList = Pick<TaskList, 'name' | 'color'> & Partial<ListSettings> & { readonly sections?: readonly Section[] }

export const createList = (uid: string, input: NewList): string => {
  const ref = doc(listsCol(uid))
  const list: TaskList = {
    id: ref.id,
    name: input.name,
    emoji: input.emoji ?? null,
    color: input.color,
    createdAt: new Date().toISOString(),
    sections: [...(input.sections ?? [])],
    pinned: false,
    archived: false,
    viewType: input.viewType ?? 'list',
    kind: input.kind ?? 'task',
    showInSmart: input.showInSmart ?? true,
  }
  setDoc(ref, list).catch(logWriteError)
  return ref.id
}

export const updateList = (uid: string, id: string, patch: ListPatch) => {
  updateDoc(doc(listsCol(uid), id), patch).catch(logWriteError)
}

export const deleteList = (uid: string, id: string) => {
  deleteDoc(doc(listsCol(uid), id)).catch(logWriteError)
}

/** Whole-array write: sections are few and edited by one person, so last write wins is fine. */
export const saveSections = (uid: string, listId: string, sections: readonly Section[]) => {
  updateDoc(doc(listsCol(uid), listId), { sections }).catch(logWriteError)
}
