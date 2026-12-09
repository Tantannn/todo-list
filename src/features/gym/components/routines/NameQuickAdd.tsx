import { Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'

type Props = {
  readonly label: string
  readonly placeholder: string
  readonly onAdd: (name: string) => void
  readonly onClose: () => void
}

/** Inline input like the task list's quick add. Stays open for the next name; Escape or blurring empty closes. */
export const NameQuickAdd = ({ label, placeholder, onAdd, onClose }: Props) => {
  const [name, setName] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onAdd(trimmed)
    setName('')
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-2 rounded-lg border border-accent pl-3">
      <Plus className="size-4 text-muted" aria-hidden />
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Escape') return
          e.stopPropagation()
          onClose()
        }}
        onBlur={() => name.trim() === '' && onClose()}
        placeholder={placeholder}
        aria-label={label}
        enterKeyHint="done"
        className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
      />
    </form>
  )
}
