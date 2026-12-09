import { useFirestoreCollection } from '@/core/useFirestoreCollection'
import { useUid } from '@/features/auth'
import { habitsQuery, mapHabits } from './habitRepo'

export const habitKeys = {
  all: (uid: string) => ['users', uid, 'habits'] as const,
}

export const useHabits = () => {
  const uid = useUid()
  return useFirestoreCollection(habitKeys.all(uid), habitsQuery(uid), mapHabits)
}
