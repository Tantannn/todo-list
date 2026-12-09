import {
  collection,
  deleteDoc,
  doc,
  orderBy,
  query,
  setDoc,
  type QuerySnapshot,
} from 'firebase/firestore'
import { db } from '@/core/firebase'
import { listSchema, type TaskList } from './types'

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
export const createList = (uid: string, name: string, color: string): string => {
  const ref = doc(listsCol(uid))
  const list: TaskList = { id: ref.id, name, color, createdAt: new Date().toISOString() }
  setDoc(ref, list).catch(logWriteError)
  return ref.id
}

export const deleteList = (uid: string, id: string) => {
  deleteDoc(doc(listsCol(uid), id)).catch(logWriteError)
}
