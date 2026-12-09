import { ChevronRight, Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useUid } from '@/features/auth'
import { createTemplate } from '../../gymRepo'
import { useTemplates } from '../../useGymData'
import { TemplateEditor } from './TemplateEditor'

type Props = {
  readonly editingId: string | undefined
  readonly onEdit: (id: string | undefined) => void
}

export const TemplatesPanel = ({ editingId, onEdit }: Props) => {
  const uid = useUid()
  const templates = useTemplates()
  const [name, setName] = useState('')

  const editing = templates.data?.find((t) => t.id === editingId)
  if (editing) return <TemplateEditor key={editing.id} template={editing} onClose={() => onEdit(undefined)} />

  const create = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onEdit(createTemplate(uid, trimmed))
    setName('')
  }

  return (
    <div className="space-y-3">
      <form onSubmit={create} className="flex items-center gap-2 rounded-xl bg-surface-2 px-3">
        <Plus className="size-5 text-muted" aria-hidden />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New template, e.g. Push"
          aria-label="New template name"
          enterKeyHint="done"
          className="h-12 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
        />
      </form>
      {templates.isPending && <p className="text-muted">Loading…</p>}
      {templates.isError && (
        <p role="alert" className="text-danger">
          Couldn't load templates: {templates.error.message}
        </p>
      )}
      {templates.data?.length === 0 && (
        <p className="p-6 text-center text-muted">No templates yet. Create one for your usual routine.</p>
      )}
      <ul className="space-y-2">
        {templates.data?.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              onClick={() => onEdit(t.id)}
              className="flex min-h-14 w-full items-center gap-3 rounded-xl bg-surface px-4 text-left"
            >
              <span className="flex-1">
                <span className="block font-medium">{t.name}</span>
                <span className="block truncate text-sm text-muted">
                  {t.exercises.map((e) => e.name).join(', ') || 'No exercises'}
                </span>
              </span>
              <ChevronRight className="size-5 text-muted" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
