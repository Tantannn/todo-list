import { Plus, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { Subtask } from '../types'
import { PriorityCheckbox } from './PriorityCheckbox'

type Props = {
  readonly subtasks: readonly Subtask[]
  readonly onChange: (next: Subtask[]) => void
}

export const SubtaskList = ({ subtasks, onChange }: Props) => {
  const [draft, setDraft] = useState('')

  const add = (e: FormEvent) => {
    e.preventDefault()
    const title = draft.trim()
    if (!title) return
    onChange([...subtasks, { id: crypto.randomUUID(), title, isCompleted: false }])
    setDraft('')
  }

  const patch = (id: string, change: Partial<Subtask>) =>
    onChange(subtasks.map((s) => (s.id === id ? { ...s, ...change } : s)))

  return (
    <section aria-label="Subtasks" className="space-y-1">
      <h3 className="text-sm font-medium text-muted">Subtasks</h3>
      <ul>
        {subtasks.map((s) => (
          <li key={s.id} className="flex items-center">
            <PriorityCheckbox
              checked={s.isCompleted}
              priority="none"
              label={`Complete subtask ${s.title}`}
              onToggle={() => patch(s.id, { isCompleted: !s.isCompleted })}
            />
            <input
              defaultValue={s.title}
              aria-label="Subtask title"
              onBlur={(e) => {
                const title = e.target.value.trim()
                if (title && title !== s.title) patch(s.id, { title })
              }}
              className={`h-11 min-w-0 flex-1 bg-transparent outline-none ${s.isCompleted ? 'text-muted line-through' : ''}`}
            />
            <button
              type="button"
              aria-label={`Delete subtask ${s.title}`}
              onClick={() => onChange(subtasks.filter((x) => x.id !== s.id))}
              className="flex size-11 items-center justify-center text-muted hover:text-danger"
            >
              <X className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="flex items-center">
        <Plus className="mx-3 size-5 text-muted" aria-hidden />
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add subtask"
          aria-label="New subtask"
          className="h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
        />
      </form>
    </section>
  )
}
