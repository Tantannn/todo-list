import { useState } from 'react'
import { useUid } from '@/features/auth'
import { breakDownTask } from '@/services/aiService'
import { createChildTasks } from '../../taskRepo'
import type { Task } from '../../types'

/** "Break down with AI": adds the steps as subtasks after the existing ones. */
export const useAiBreakdown = (task: Task, lastChildOrder: number) => {
  const uid = useUid()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Not aborted on unmount: the user asked for this task's breakdown, and the children are
  // created by parent id, so finishing after they navigate away is still correct.
  const run = async () => {
    if (pending) return
    setPending(true)
    setError(null)
    const result = await breakDownTask(task.title, task.notes)
    setPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    createChildTasks(uid, task, result.value, lastChildOrder)
  }

  return { pending, error, run }
}
