import { Loader2, Plus, Sparkles } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toDayKey } from '@/core/dates'
import { useUid } from '@/features/auth'
import { useLists } from '@/features/lists'
import { parseQuickAdd } from '@/services/aiService'
import { parseTags } from '../tagLogic'
import { createTask } from '../taskRepo'
import type { ViewKey } from '../types'

/** New tasks inherit context from the current view (list, or today's date). */
const defaultsFor = (view: ViewKey): { listId: string | null; dueDate: string | null; tags: string[] } => {
  if (view.kind === 'list') return { listId: view.listId, dueDate: null, tags: [] }
  if (view.kind === 'tag') return { listId: null, dueDate: null, tags: [view.tag] }
  if (view.view === 'today' || view.view === 'week') return { listId: null, dueDate: toDayKey(new Date()), tags: [] }
  return { listId: null, dueDate: null, tags: [] }
}

const mergeTags = (a: readonly string[], b: readonly string[]) => [...new Set([...a, ...b])]

export const QuickAdd = ({ view }: { readonly view: ViewKey }) => {
  const uid = useUid()
  const lists = useLists().data ?? []
  const [title, setTitle] = useState('')
  const [aiOn, setAiOn] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submitAi = async (text: string, tags: readonly string[]) => {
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
    createTask(uid, {
      ...rest,
      listId: list?.id ?? defaults.listId,
      dueDate: dueDate ?? defaults.dueDate,
      tags: mergeTags(defaults.tags, tags),
    })
    setTitle('')
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const parsed = parseTags(title)
    if (!parsed.title || pending) return
    if (aiOn) {
      void submitAi(parsed.title, parsed.tags)
      return
    }
    const defaults = defaultsFor(view)
    createTask(uid, { ...defaults, title: parsed.title, tags: mergeTags(defaults.tags, parsed.tags) })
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
          placeholder={aiOn ? 'e.g. "Gym every Mon 7am, high priority"' : 'Add task, #tag, press Enter to save'}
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
