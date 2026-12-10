import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  increment,
  orderBy,
  query,
  setDoc,
  updateDoc,
  type QuerySnapshot,
} from 'firebase/firestore'
import { db } from '@/core/firebase'
import { habitSchema, type Habit, type HabitSettings } from './types'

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
export const createHabit = (uid: string, settings: HabitSettings): string => {
  const ref = doc(habitsCol(uid))
  const habit: Habit = {
    ...settings,
    id: ref.id,
    checkIns: [],
    amounts: {},
    notes: {},
    createdAt: new Date().toISOString(),
    archived: false,
  }
  setDoc(ref, habit).catch(logWriteError)
  return ref.id
}

export const updateHabit = (uid: string, id: string, patch: Partial<HabitSettings> & { readonly archived?: boolean }) => {
  updateDoc(doc(habitsCol(uid), id), patch).catch(logWriteError)
}

export const deleteHabit = (uid: string, id: string) => {
  deleteDoc(doc(habitsCol(uid), id)).catch(logWriteError)
}

type CheckTarget = Pick<Habit, 'id' | 'goal'>

/**
 * arrayUnion/arrayRemove so concurrent toggles from two devices don't overwrite each other.
 * Checking an amount habit fills the day's amount; unchecking clears its amount and note.
 */
export const setCheckIn = (uid: string, habit: CheckTarget, dayKey: string, checked: boolean) => {
  const ref = doc(habitsCol(uid), habit.id)
  const write = checked
    ? updateDoc(ref, {
        checkIns: arrayUnion(dayKey),
        ...(habit.goal.kind === 'amount' && { [`amounts.${dayKey}`]: habit.goal.target }),
      })
    : updateDoc(ref, {
        checkIns: arrayRemove(dayKey),
        [`amounts.${dayKey}`]: deleteField(),
        [`notes.${dayKey}`]: deleteField(),
      })
  write.catch(logWriteError)
}

/**
 * Adds to an amount goal's day total (atomic increment). Returns true when this step completes
 * the day, which then joins checkIns. Completion is judged on this device's snapshot.
 */
export const addAmount = (uid: string, habit: Pick<Habit, 'id' | 'goal' | 'amounts'>, dayKey: string, step: number): boolean => {
  if (habit.goal.kind !== 'amount') return false
  const total = (habit.amounts[dayKey] ?? 0) + step
  const completes = total >= habit.goal.target
  updateDoc(doc(habitsCol(uid), habit.id), {
    [`amounts.${dayKey}`]: increment(step),
    ...(completes && { checkIns: arrayUnion(dayKey) }),
  }).catch(logWriteError)
  return completes
}

/** Field-path write so notes for other days (maybe from another device) are untouched. Empty text deletes. */
export const setCheckInNote = (uid: string, id: string, dayKey: string, text: string) => {
  const value = text.trim() ? text.trim() : deleteField()
  updateDoc(doc(habitsCol(uid), id), { [`notes.${dayKey}`]: value }).catch(logWriteError)
}
