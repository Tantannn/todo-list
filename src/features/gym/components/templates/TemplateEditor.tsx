import { ArrowLeft, Plus, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useUid } from '@/features/auth'
import { deleteTemplate, updateTemplate } from '../../gymRepo'
import { MAX_TEMPLATE_SETS, type TemplateExercise, type WorkoutTemplate } from '../../types'

type Props = {
  readonly template: WorkoutTemplate
  readonly onClose: () => void
}

// Parent renders with key={template.id} so uncontrolled inputs reset per template.
export const TemplateEditor = ({ template, onClose }: Props) => {
  const uid = useUid()
  const [draft, setDraft] = useState('')
  const saveExercises = (exercises: TemplateExercise[]) => updateTemplate(uid, template.id, { exercises })
  const patchExercise = (id: string, patch: Partial<TemplateExercise>) =>
    saveExercises(template.exercises.map((e) => (e.id === id ? { ...e, ...patch } : e)))

  const add = (e: FormEvent) => {
    e.preventDefault()
    const name = draft.trim()
    if (!name) return
    saveExercises([...template.exercises, { id: crypto.randomUUID(), name, sets: 3 }])
    setDraft('')
  }

  const remove = () => {
    if (!confirm(`Delete template "${template.name}"?`)) return
    deleteTemplate(uid, template.id)
    onClose()
  }

  return (
    <div className="space-y-3">
      <header className="flex items-center gap-1">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back to templates"
          className="flex size-11 items-center justify-center text-muted"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </button>
        <input
          defaultValue={template.name}
          aria-label="Template name"
          onBlur={(e) => {
            const name = e.target.value.trim()
            if (name && name !== template.name) updateTemplate(uid, template.id, { name })
          }}
          className="min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none"
        />
        <button
          type="button"
          onClick={remove}
          aria-label="Delete template"
          className="flex size-11 items-center justify-center text-muted hover:text-danger"
        >
          <Trash2 className="size-5" aria-hidden />
        </button>
      </header>

      <ul className="space-y-2">
        {template.exercises.map((ex) => (
          <li key={ex.id} className="flex items-center gap-2 rounded-xl bg-surface px-3">
            <input
              defaultValue={ex.name}
              aria-label="Exercise name"
              onBlur={(e) => {
                const name = e.target.value.trim()
                if (name && name !== ex.name) patchExercise(ex.id, { name })
              }}
              className="h-11 min-w-0 flex-1 bg-transparent outline-none"
            />
            <label className="flex items-center gap-1 text-sm text-muted">
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_TEMPLATE_SETS}
                value={ex.sets}
                onChange={(e) => {
                  const sets = Math.min(MAX_TEMPLATE_SETS, Math.max(1, Math.round(Number(e.target.value) || 1)))
                  patchExercise(ex.id, { sets })
                }}
                className="h-11 w-14 rounded-lg bg-surface-2 text-center text-fg tabular-nums outline-none"
              />
              sets
            </label>
            <button
              type="button"
              onClick={() => saveExercises(template.exercises.filter((e) => e.id !== ex.id))}
              aria-label={`Remove ${ex.name}`}
              className="flex size-11 items-center justify-center text-muted hover:text-danger"
            >
              <X className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={add} className="flex items-center gap-2 rounded-xl bg-surface-2 px-3">
        <Plus className="size-5 text-muted" aria-hidden />
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add exercise, e.g. Bench Press"
          aria-label="New exercise name"
          enterKeyHint="done"
          className="h-12 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
        />
      </form>
    </div>
  )
}
