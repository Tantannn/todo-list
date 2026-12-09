import { Loader2, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useUid } from '@/features/auth'
import { breakDownTask } from '@/services/aiService'
import { appendSubtasks } from '../taskRepo'
import type { Task } from '../types'

export const AiBreakdownButton = ({ task }: { readonly task: Task }) => {
  const uid = useUid()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Not aborted on unmount: the user asked for this task's breakdown, and arrayUnion
  // appends to that task by id, so finishing after they navigate away is still correct.
  const run = async () => {
    setPending(true)
    setError(null)
    const result = await breakDownTask(task.title, task.notes)
    setPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    appendSubtasks(uid, task.id, result.value)
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={run}
        disabled={pending}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-line text-sm text-accent disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <Sparkles className="size-4" aria-hidden />
        )}
        {pending ? 'Thinking…' : 'Break down with AI'}
      </button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
