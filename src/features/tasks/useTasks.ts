import { useFirestoreCollection } from '@/core/useFirestoreCollection'
import { useUid } from '@/features/auth'
import { mapTasks, tasksQuery } from './taskRepo'

export const taskKeys = {
  all: (uid: string) => ['users', uid, 'tasks'] as const,
}

export const useTasks = () => {
  const uid = useUid()
  return useFirestoreCollection(taskKeys.all(uid), tasksQuery(uid), mapTasks)
}
