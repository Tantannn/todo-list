import { useEffect, useEffectEvent } from 'react'
import { useUid } from '@/features/auth'
import { writeSubtaskMigration } from '../taskRepo'
import { legacySubtaskMigration } from './taskTree'
import type { Task } from '../types'

/** Turns legacy embedded subtasks into child tasks. Runs from the app shell; a no-op once migrated. */
export const useSubtaskMigration = (tasks: readonly Task[] | undefined) => {
  const uid = useUid()
  // Parents still holding embedded subtasks; empty after the migration's writes land.
  const key = tasks ? legacySubtaskMigration(tasks).parentIds.join(',') : ''

  // Reads the latest tasks without re-running on every snapshot, only when `key` changes.
  const migrate = useEffectEvent(() => {
    if (!tasks) return
    const plan = legacySubtaskMigration(tasks)
    writeSubtaskMigration(uid, plan.creates, plan.parentIds)
  })

  useEffect(() => {
    if (key) migrate()
  }, [key])
}
