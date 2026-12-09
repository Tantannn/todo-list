import { X } from 'lucide-react'
import { useState, type FormEvent, type Ref } from 'react'
import type { Comment } from '../../types'

type Props = {
  readonly comments: readonly Comment[]
  readonly inputRef: Ref<HTMLInputElement>
  /** Mounted from the footer's comment button: focus the input right away. */
  readonly autoFocus: boolean
  readonly onAdd: (text: string) => void
  readonly onRemove: (id: string) => void
}

const stamp = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Timestamped comments under the subtasks; the footer's comment button focuses the input. */
export const CommentList = ({ comments, inputRef, autoFocus, onAdd, onRemove }: Props) => {
  const [draft, setDraft] = useState('')

  const add = (e: FormEvent) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    onAdd(text)
    setDraft('')
  }

  return (
    <section aria-label="Comments" className="space-y-2">
      <h3 className="text-xs font-medium text-muted">Comments</h3>
      <ul className="space-y-2">
        {comments.map((c) => (
          <li key={c.id} className="group flex items-start gap-2 rounded-lg bg-surface-2/60 px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="whitespace-pre-wrap break-words text-sm">{c.text}</p>
              <time dateTime={c.createdAt} className="text-xs text-muted">
                {stamp(c.createdAt)}
              </time>
            </div>
            <button
              type="button"
              aria-label="Delete comment"
              onClick={() => onRemove(c.id)}
              className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted opacity-0 hover:text-danger focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
            >
              <X className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add}>
        <input
          ref={inputRef}
          autoFocus={autoFocus}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write a comment, press Enter to send"
          aria-label="New comment"
          className="h-9 w-full rounded-md border border-line bg-bg px-3 text-sm outline-none placeholder:text-muted focus:border-accent"
        />
      </form>
    </section>
  )
}
