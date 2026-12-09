import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  orderBy,
  query,
  setDoc,
  updateDoc,
  type QuerySnapshot,
} from 'firebase/firestore'
import { db } from '@/core/firebase'
import { habitSchema, type Frequency, type Habit } from './types'

const habitsCol = (uid: string) => collection(db, 'users', uid, 'habits')

export const habitsQuery = (uid: string) => query(habitsCol(uid), orderBy('createdAt'))

export const mapHabits = (snap: QuerySnapshot): Habit[] =>
  snap.docs.flatMap((d) => {
    const parsed = habitSchema.safeParse({ ...d.data(), id: d.id })
    if (!parsed.success) console.warn('[habits] skipping malformed doc', d.id, parsed.error)
    return parsed.success ? [parsed.data] : []
  })

const logWriteError = (err: unknown) => console.error('[habits] write failed', err)

// Writes are not awaited: offline they resolve only after reaching the server.
export const createHabit = (
  uid: string,
  name: string,
  frequency: Frequency,
  color: string | null,
): string => {
  const ref = doc(habitsCol(uid))
  const habit: Habit = {
    id: ref.id,
    name,
    color,
    frequency,
    checkIns: [],
    createdAt: new Date().toISOString(),
    archived: false,
  }
  setDoc(ref, habit).catch(logWriteError)
  return ref.id
}

export const updateHabit = (
  uid: string,
  id: string,
  patch: Partial<Pick<Habit, 'name' | 'color' | 'frequency' | 'archived'>>,
) => {
  updateDoc(doc(habitsCol(uid), id), patch).catch(logWriteError)
}

/** arrayUnion/arrayRemove so concurrent toggles from two devices don't overwrite each other. */
export const setCheckIn = (uid: string, id: string, dayKey: string, checked: boolean) => {
  updateDoc(doc(habitsCol(uid), id), {
    checkIns: checked ? arrayUnion(dayKey) : arrayRemove(dayKey),
  }).catch(logWriteError)
}
