import { ChevronRight, FileText, Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { PriorityCheckbox } from '../PriorityCheckbox'
import type { Task } from '../../types'

type Props = {
  readonly parentTitle: string
  /** Live direct children; open ones first. */
  readonly subtasks: readonly Task[]
  /** Ids that have subtasks of their own (shows a ">" hint). */
  readonly hasChildren: (id: string) => boolean
  readonly onToggle: (task: Task) => void
  readonly onOpen: (id: string) => void
  readonly onAdd: (title: string) => void
}

/** Subtasks are real tasks: click one to open it (and add subtasks to it in turn). */
export const ChildTaskList = ({ parentTitle, subtasks, hasChildren, onToggle, onOpen, onAdd }: Props) => {
  const [draft, setDraft] = useState('')

  const add = (e: FormEvent) => {
    e.preventDefault()
    const title = draft.trim()
    if (!title) return
    onAdd(title)
    setDraft('')
  }

  return (
    <section aria-label={`Subtasks of ${parentTitle}`}>
      <ul>
        {subtasks.map((t) => (
          <li key={t.id} className="flex items-center rounded-lg hover:bg-surface-2/60">
            <PriorityCheckbox status={t.status} priority={t.priority} label={`Complete ${t.title}`} onToggle={() => onToggle(t)} />
            <button
              type="button"
              onClick={() => onOpen(t.id)}
              className="flex min-h-11 min-w-0 flex-1 items-center gap-2 pr-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-accent pointer-fine:min-h-9"
            >
              <span className={`min-w-0 flex-1 truncate ${t.status === 'open' ? '' : 'text-muted line-through'}`}>{t.title}</span>
              {t.notes && <FileText className="size-3.5 shrink-0 text-muted" aria-label="Has notes" />}
              {hasChildren(t.id) && <ChevronRight className="size-4 shrink-0 text-muted" aria-label="Has subtasks" />}
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="flex items-center text-accent">
        <Plus className="mx-3 size-4 shrink-0" aria-hidden />
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add Subtask"
          aria-label="New subtask"
          className="h-10 min-w-0 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-accent"
        />
      </form>
    </section>
  )
}
