import { useEffect } from 'react'
import { useUid } from '@/features/auth'
import { expiredTrash } from './taskLogic'
import { purgeTasks } from './taskRepo'
import type { Task } from './types'

/** Deletes tasks trashed more than 30 days ago. Runs from the app shell whenever the set changes. */
export const useTrashPurge = (tasks: readonly Task[] | undefined) => {
  const uid = useUid()
  // Firestore ids never contain commas; the joined string is a stable effect key.
  const key = tasks ? expiredTrash(tasks).join(',') : ''

  useEffect(() => {
    if (key) purgeTasks(uid, key.split(','))
  }, [uid, key])
}
