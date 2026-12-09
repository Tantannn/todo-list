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
import type { z } from 'zod'
import { db } from '@/core/firebase'
import { templateSchema, workoutSchema, type Workout, type WorkoutTemplate } from './types'

const templatesCol = (uid: string) => collection(db, 'users', uid, 'workoutTemplates')
const workoutsCol = (uid: string) => collection(db, 'users', uid, 'workouts')

export const templatesQuery = (uid: string) => query(templatesCol(uid), orderBy('createdAt'))
export const workoutsQuery = (uid: string) => query(workoutsCol(uid), orderBy('startedAt', 'desc'))

const parseDocs =
  <S extends z.ZodType>(schema: S, label: string) =>
  (snap: QuerySnapshot): z.infer<S>[] =>
    snap.docs.flatMap((d) => {
      const parsed = schema.safeParse({ ...d.data(), id: d.id })
      if (!parsed.success) console.warn(`[${label}] skipping malformed doc`, d.id, parsed.error)
      return parsed.success ? [parsed.data] : []
    })

export const mapTemplates = parseDocs(templateSchema, 'workoutTemplates')
export const mapWorkouts = parseDocs(workoutSchema, 'workouts')

const logWriteError = (err: unknown) => console.error('[gym] write failed', err)

// Fire-and-forget writes: the snapshot listener shows them instantly, even offline.
export const createTemplate = (uid: string, name: string): string => {
  const ref = doc(templatesCol(uid))
  const template: WorkoutTemplate = { id: ref.id, name, exercises: [], createdAt: new Date().toISOString() }
  setDoc(ref, template).catch(logWriteError)
  return ref.id
}

export const updateTemplate = (
  uid: string,
  id: string,
  patch: Partial<Pick<WorkoutTemplate, 'name' | 'exercises'>>,
) => {
  updateDoc(doc(templatesCol(uid), id), patch).catch(logWriteError)
}

export const deleteTemplate = (uid: string, id: string) => {
  deleteDoc(doc(templatesCol(uid), id)).catch(logWriteError)
}

export const saveWorkout = (uid: string, workout: Workout) => {
  setDoc(doc(workoutsCol(uid), workout.id), workout).catch(logWriteError)
}

export const deleteWorkout = (uid: string, id: string) => {
  deleteDoc(doc(workoutsCol(uid), id)).catch(logWriteError)
}
