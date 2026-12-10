import { Loader2, Plus, Sparkles } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useUid } from '@/features/auth'
import { useLists } from '@/features/lists'
import { parseQuickAdd } from '@/services/aiService'
import { parseTags } from '../tags/tagLogic'
import { createTask } from '../taskRepo'
import { viewDefaults } from '../views/grouping'
import type { ViewKey } from '../types'
import { useNewItemKind } from './useNewItemKind'

const mergeTags = (a: readonly string[], b: readonly string[]) => [...new Set([...a, ...b])]

type Props = {
  readonly view: ViewKey
  /** Bottom sheet on phones focuses the input as soon as it opens. */
  readonly autoFocus?: boolean
}

export const QuickAdd = ({ view, autoFocus = false }: Props) => {
  const uid = useUid()
  const lists = useLists().data ?? []
  const kind = useNewItemKind(viewDefaults(view).listId)
  const [title, setTitle] = useState('')
  const [aiOn, setAiOn] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submitAi = async (text: string, tags: readonly string[]) => {
    const defaults = viewDefaults(view)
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
      kind,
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
    const defaults = viewDefaults(view)
    createTask(uid, { ...defaults, kind, title: parsed.title, tags: mergeTags(defaults.tags, parsed.tags) })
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
          autoFocus={autoFocus}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          readOnly={pending}
          placeholder={aiOn ? 'e.g. "Gym every Mon 7am, high priority"' : `Add ${kind}, #tag, press Enter to save`}
          aria-label="New task title"
          enterKeyHint="done"
          className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted pointer-fine:h-10"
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
          className={`flex size-12 shrink-0 items-center justify-center rounded-xl pointer-fine:size-10 ${aiOn ? 'text-accent' : 'text-muted'}`}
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
