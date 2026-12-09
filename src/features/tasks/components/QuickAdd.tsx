import { Loader2, Plus, Sparkles } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toDayKey } from '@/core/dates'
import { useUid } from '@/features/auth'
import { useLists } from '@/features/lists'
import { parseQuickAdd } from '@/services/aiService'
import { createTask } from '../taskRepo'
import type { ViewKey } from '../types'

/** New tasks inherit context from the current view (list, or today's date). */
const defaultsFor = (view: ViewKey) => {
  if (view.kind === 'list') return { listId: view.listId, dueDate: null }
  if (view.view === 'today' || view.view === 'week') return { listId: null, dueDate: toDayKey(new Date()) }
  return { listId: null, dueDate: null }
}

export const QuickAdd = ({ view }: { readonly view: ViewKey }) => {
  const uid = useUid()
  const lists = useLists().data ?? []
  const [title, setTitle] = useState('')
  const [aiOn, setAiOn] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submitAi = async (text: string) => {
    const defaults = defaultsFor(view)
    setPending(true)
    setError(null)
    const result = await parseQuickAdd(text, lists.map((l) => l.name))
    setPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    const { listName, dueDate, ...rest } = result.value
    const list = listName ? lists.find((l) => l.name.toLowerCase() === listName.toLowerCase()) : undefined
    createTask(uid, { ...rest, listId: list?.id ?? defaults.listId, dueDate: dueDate ?? defaults.dueDate })
    setTitle('')
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed || pending) return
    if (aiOn) {
      void submitAi(trimmed)
      return
    }
    createTask(uid, { title: trimmed, ...defaultsFor(view) })
    setTitle('')
  }

  return (
    <div className="space-y-1">
      <form onSubmit={submit} className="flex items-center gap-2 rounded-xl bg-surface-2 pl-3">
        {pending ? (
          <Loader2 className="size-5 animate-spin text-accent" aria-hidden />
        ) : (
          <Plus className="size-5 text-muted" aria-hidden />
        )}
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          readOnly={pending}
          placeholder={aiOn ? 'e.g. "Gym every Mon 7am, high priority"' : 'Add task, press Enter to save'}
          aria-label="New task title"
          enterKeyHint="done"
          className="h-12 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
        />
        <button
          type="button"
          aria-pressed={aiOn}
          aria-label="AI Parse"
          title="AI Parse"
          onClick={() => {
            setAiOn(!aiOn)
            setError(null)
          }}
          className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${aiOn ? 'text-accent' : 'text-muted'}`}
        >
          <Sparkles className="size-5" aria-hidden />
        </button>
      </form>
      {error && (
        <p role="alert" className="px-1 text-sm text-danger">
          {error} Your text is kept — turn off AI Parse to add it as-is.
        </p>
      )}
    </div>
  )
}
