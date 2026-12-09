import { X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { normalizeTag } from '../tagLogic'

type Props = {
  readonly tags: readonly string[]
  readonly onChange: (next: string[]) => void
}

export const TagEditor = ({ tags, onChange }: Props) => {
  const [draft, setDraft] = useState('')

  const add = (e: FormEvent) => {
    e.preventDefault()
    const tag = normalizeTag(draft)
    if (tag && !tags.includes(tag)) onChange([...tags, tag])
    setDraft('')
  }

  return (
    <section aria-label="Tags" className="space-y-1">
      <h3 className="text-sm text-muted">Tags</h3>
      <form onSubmit={add} className="flex flex-wrap items-center gap-1.5">
        {tags.map((tag) => (
          <span key={tag} className="flex items-center rounded-full bg-surface-2 pl-2.5 text-sm">
            #{tag}
            <button
              type="button"
              aria-label={`Remove tag ${tag}`}
              onClick={() => onChange(tags.filter((t) => t !== tag))}
              className="flex size-8 items-center justify-center text-muted hover:text-danger"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add tag"
          aria-label="New tag"
          className="h-9 min-w-24 flex-1 bg-transparent outline-none placeholder:text-muted"
        />
      </form>
    </section>
  )
}
