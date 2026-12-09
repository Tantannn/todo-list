import { useEffect } from 'react'
import { useFirestoreCollection } from '@/core/useFirestoreCollection'
import { useUid } from '@/features/auth'
import {
  customExercisesQuery,
  mapCustomExercises,
  mapRoutines,
  mapWorkouts,
  migrateLegacyTemplates,
  routinesQuery,
  workoutsQuery,
} from './gymRepo'

export const gymKeys = {
  routines: (uid: string) => ['users', uid, 'routines'] as const,
  customExercises: (uid: string) => ['users', uid, 'customExercises'] as const,
  workouts: (uid: string) => ['users', uid, 'workouts'] as const,
}

const migrationStarted = new Set<string>()

export const useRoutines = () => {
  const uid = useUid()
  // Once per user per app run; the marker doc makes it a no-op after the first success.
  useEffect(() => {
    if (migrationStarted.has(uid)) return
    migrationStarted.add(uid)
    migrateLegacyTemplates(uid).catch((err) => {
      migrationStarted.delete(uid)
      console.error('[gym] template migration failed', err)
    })
  }, [uid])
  return useFirestoreCollection(gymKeys.routines(uid), routinesQuery(uid), mapRoutines)
}

export const useCustomExercises = () => {
  const uid = useUid()
  return useFirestoreCollection(gymKeys.customExercises(uid), customExercisesQuery(uid), mapCustomExercises)
}

/** Newest first. */
export const useWorkouts = () => {
  const uid = useUid()
  return useFirestoreCollection(gymKeys.workouts(uid), workoutsQuery(uid), mapWorkouts)
}
