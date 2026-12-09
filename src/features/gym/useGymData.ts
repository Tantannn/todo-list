import { useFirestoreCollection } from '@/core/useFirestoreCollection'
import { useUid } from '@/features/auth'
import { mapTemplates, mapWorkouts, templatesQuery, workoutsQuery } from './gymRepo'

export const gymKeys = {
  templates: (uid: string) => ['users', uid, 'workoutTemplates'] as const,
  workouts: (uid: string) => ['users', uid, 'workouts'] as const,
}

export const useTemplates = () => {
  const uid = useUid()
  return useFirestoreCollection(gymKeys.templates(uid), templatesQuery(uid), mapTemplates)
}

/** Newest first. */
export const useWorkouts = () => {
  const uid = useUid()
  return useFirestoreCollection(gymKeys.workouts(uid), workoutsQuery(uid), mapWorkouts)
}
