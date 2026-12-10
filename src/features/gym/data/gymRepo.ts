import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
} from 'firebase/firestore'
import type { z } from 'zod'
import { db } from '@/core/firebase'
import type { Equipment, Muscle } from '../exercises/exerciseLibrary'
import { newDay, sortRoutines, templateToRoutine } from '../routines/routineLogic'
import {
  customExerciseSchema,
  legacyTemplateSchema,
  routineSchema,
  workoutSchema,
  type CustomExercise,
  type Routine,
  type RoutineDay,
  type Workout,
} from '../types'

const routinesCol = (uid: string) => collection(db, 'users', uid, 'routines')
const customExercisesCol = (uid: string) => collection(db, 'users', uid, 'customExercises')
const workoutsCol = (uid: string) => collection(db, 'users', uid, 'workouts')
const legacyTemplatesCol = (uid: string) => collection(db, 'users', uid, 'workoutTemplates')
const migrationDoc = (uid: string) => doc(db, 'users', uid, 'gymSettings', 'migration')

export const routinesQuery = (uid: string) => query(routinesCol(uid), orderBy('createdAt'))
export const customExercisesQuery = (uid: string) => query(customExercisesCol(uid), orderBy('name'))
export const workoutsQuery = (uid: string) => query(workoutsCol(uid), orderBy('startedAt', 'desc'))

const parseDocs =
  <S extends z.ZodType>(schema: S, label: string) =>
  (docs: readonly QueryDocumentSnapshot[]): z.infer<S>[] =>
    docs.flatMap((d) => {
      const parsed = schema.safeParse({ ...d.data(), id: d.id })
      if (!parsed.success) console.warn(`[${label}] skipping malformed doc`, d.id, parsed.error)
      return parsed.success ? [parsed.data] : []
    })

const parseRoutines = parseDocs(routineSchema, 'routines')
const parseCustomExercises = parseDocs(customExerciseSchema, 'customExercises')
const parseWorkouts = parseDocs(workoutSchema, 'workouts')
const parseLegacyTemplates = parseDocs(legacyTemplateSchema, 'workoutTemplates')

export const mapRoutines = (snap: QuerySnapshot) => sortRoutines(parseRoutines(snap.docs))
export const mapCustomExercises = (snap: QuerySnapshot) => parseCustomExercises(snap.docs)
export const mapWorkouts = (snap: QuerySnapshot) => parseWorkouts(snap.docs)

const logWriteError = (err: unknown) => console.error('[gym] write failed', err)

// Fire-and-forget writes: the snapshot listener shows them instantly, even offline.
export const createRoutine = (uid: string, name: string, days: RoutineDay[] = [newDay('Day 1')]): string => {
  const ref = doc(routinesCol(uid))
  const now = new Date()
  const routine: Routine = { id: ref.id, name, days, createdAt: now.toISOString(), sortOrder: now.getTime() }
  setDoc(ref, routine).catch(logWriteError)
  return ref.id
}

export const updateRoutine = (uid: string, id: string, patch: Partial<Pick<Routine, 'name' | 'days'>>) => {
  updateDoc(doc(routinesCol(uid), id), patch).catch(logWriteError)
}

/** One batch: sortOrder = position for every routine in `ids`. */
export const writeRoutineOrder = (uid: string, ids: readonly string[]) => {
  const batch = writeBatch(db)
  ids.forEach((id, i) => batch.update(doc(routinesCol(uid), id), { sortOrder: i }))
  batch.commit().catch(logWriteError)
}

export const deleteRoutine = (uid: string, id: string) => {
  deleteDoc(doc(routinesCol(uid), id)).catch(logWriteError)
}

export const createCustomExercise = (uid: string, name: string, muscle: Muscle, equipment: Equipment): CustomExercise => {
  const ref = doc(customExercisesCol(uid))
  const exercise: CustomExercise = { id: ref.id, name, muscle, equipment, createdAt: new Date().toISOString() }
  setDoc(ref, exercise).catch(logWriteError)
  return exercise
}

export const saveWorkout = (uid: string, workout: Workout) => {
  setDoc(doc(workoutsCol(uid), workout.id), workout).catch(logWriteError)
}

export const deleteWorkout = (uid: string, id: string) => {
  deleteDoc(doc(workoutsCol(uid), id)).catch(logWriteError)
}

/**
 * One-time: workoutTemplates -> one-day routines, in one batch with a gymSettings/migration marker.
 * Skipped once marked or when routines already exist. Routine ids reuse template ids, so a re-run overwrites.
 */
export const migrateLegacyTemplates = async (uid: string): Promise<void> => {
  if ((await getDoc(migrationDoc(uid))).exists()) return
  const marker = { templatesToRoutinesAt: new Date().toISOString() }
  const existing = await getDocs(query(routinesCol(uid), limit(1)))
  const templates = existing.empty ? parseLegacyTemplates((await getDocs(legacyTemplatesCol(uid))).docs) : []
  const batch = writeBatch(db)
  for (const t of templates) batch.set(doc(routinesCol(uid), t.id), templateToRoutine(t))
  batch.set(migrationDoc(uid), marker)
  await batch.commit()
}
