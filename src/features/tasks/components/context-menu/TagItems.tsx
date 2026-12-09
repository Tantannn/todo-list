import { Check, Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { normalizeTag } from '../../tags/tagLogic'
import { MENU_ITEM } from '../menu/PopupMenu'
import { useTagCounts } from '../../tags/useTagCounts'

type Props = {
  readonly tags: readonly string[]
  /** Saves without closing the menu, so several tags can be toggled in a row. */
  readonly onChange: (tags: string[]) => void
}

export const TagItems = ({ tags, onChange }: Props) => {
  const known = useTagCounts().map((t) => t.tag)
  const [draft, setDraft] = useState('')
  const all = [...new Set([...tags, ...known])]

  const toggle = (tag: string) => onChange(tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag])

  const add = (e: FormEvent) => {
    e.preventDefault()
    const tag = normalizeTag(draft)
    if (tag && !tags.includes(tag)) onChange([...tags, tag])
    setDraft('')
  }

  return (
    <>
      <form onSubmit={add} className="flex h-9 items-center gap-2 border-b border-line px-2.5 pb-1">
        <Plus className="size-4 shrink-0 text-muted" aria-hidden />
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="New tag"
          aria-label="New tag"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
        />
      </form>
      <div className="max-h-64 overflow-y-auto pt-1">
        {all.length === 0 && <p className="px-2.5 py-2 text-sm text-muted">No tags yet</p>}
        {all.map((tag) => (
          <button
            key={tag}
            type="button"
            role="menuitemcheckbox"
            aria-checked={tags.includes(tag)}
            tabIndex={-1}
            onClick={() => toggle(tag)}
            className={MENU_ITEM}
          >
            <span className="text-muted" aria-hidden>
              #
            </span>
            <span className="min-w-0 flex-1 truncate">{tag}</span>
            {tags.includes(tag) && <Check className="size-4 text-accent" aria-hidden />}
          </button>
        ))}
      </div>
    </>
  )
}
