import { useRef, useState } from 'react'

type Props = {
  readonly title: string
  readonly onSave: (title: string) => void
  /** refocus: true when the user ended with Enter/Escape (focus returns to the row). */
  readonly onDone: (refocus: boolean) => void
  readonly label?: string
}

/** Enter/blur save, Escape cancels; an empty title is rejected (Enter) or reverted (blur). */
export const InlineTitle = ({ title, onSave, onDone, label = 'Task title' }: Props) => {
  const closed = useRef(false)
  const [draft, setDraft] = useState(title)
  const [invalid, setInvalid] = useState(false)

  const finish = (save: boolean, refocus: boolean) => {
    if (closed.current) return
    const next = draft.trim()
    if (save && !next && refocus) {
      setInvalid(true)
      return
    }
    closed.current = true
    if (save && next && next !== title) onSave(next)
    onDone(refocus)
  }

  return (
    <input
      autoFocus
      value={draft}
      aria-label={label}
      aria-invalid={invalid}
      onChange={(e) => {
        setDraft(e.target.value)
        setInvalid(false)
      }}
      onFocus={(e) => e.target.select()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') finish(true, true)
        if (e.key !== 'Escape') return
        e.stopPropagation()
        finish(false, true)
      }}
      onBlur={() => finish(true, false)}
      className={`h-9 min-w-0 flex-1 rounded-md border bg-bg px-2 outline-none ${invalid ? 'border-danger' : 'border-accent'}`}
    />
  )
}
