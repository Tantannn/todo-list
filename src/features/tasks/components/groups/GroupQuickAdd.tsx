import { Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useUid } from '@/features/auth'
import type { TaskDefaults } from '../../views/grouping'
import { parseTags } from '../../tags/tagLogic'
import { createTask } from '../../taskRepo'

type Props = {
  readonly label: string
  readonly defaults: TaskDefaults
  /** sortOrder of the group's first task; the new task goes above it. */
  readonly topSortOrder: number | undefined
  readonly onClose: () => void
}

/** Inline input under a group header. Stays open for the next task; Escape or blurring empty closes. */
export const GroupQuickAdd = ({ label, defaults, topSortOrder, onClose }: Props) => {
  const uid = useUid()
  const [title, setTitle] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const parsed = parseTags(title)
    if (!parsed.title) return
    createTask(uid, {
      ...defaults,
      title: parsed.title,
      tags: [...new Set([...defaults.tags, ...parsed.tags])],
      sortOrder: (topSortOrder ?? Date.now()) - 1,
    })
    setTitle('')
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-2 rounded-lg border border-accent pl-3">
      <Plus className="size-4 text-muted" aria-hidden />
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Escape') return
          e.stopPropagation()
          onClose()
        }}
        onBlur={() => title.trim() === '' && onClose()}
        placeholder="Add task, press Enter to save"
        aria-label={`New task in ${label}`}
        enterKeyHint="done"
        className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
      />
    </form>
  )
}
