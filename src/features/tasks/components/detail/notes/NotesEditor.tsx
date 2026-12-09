import { Bold, Heading, Italic, List, ListChecks } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import { applyFormat, type Format } from './notesFormat'

type Props = {
  readonly notes: string
  /** Footer "A" toggles the markdown toolbar. */
  readonly formatting: boolean
  readonly onSave: (notes: string) => void
}

const TOOLS: readonly { format: Format; label: string; icon: ReactNode }[] = [
  { format: 'heading', label: 'Heading', icon: <Heading className="size-4" aria-hidden /> },
  { format: 'bold', label: 'Bold', icon: <Bold className="size-4" aria-hidden /> },
  { format: 'italic', label: 'Italic', icon: <Italic className="size-4" aria-hidden /> },
  { format: 'bullet', label: 'Bulleted list', icon: <List className="size-4" aria-hidden /> },
  { format: 'checklist', label: 'Checklist', icon: <ListChecks className="size-4" aria-hidden /> },
]

// Parent remounts per task (key), so the uncontrolled textarea resets when switching tasks.
export const NotesEditor = ({ notes, formatting, onSave }: Props) => {
  const ref = useRef<HTMLTextAreaElement>(null)

  const format = (f: Format) => {
    const el = ref.current
    if (!el) return
    const next = applyFormat({ value: el.value, start: el.selectionStart, end: el.selectionEnd }, f)
    el.value = next.value
    el.focus()
    el.setSelectionRange(next.start, next.end)
    onSave(next.value)
  }

  return (
    <div>
      {formatting && (
        <div role="toolbar" aria-label="Formatting" className="mb-1 flex gap-0.5">
          {TOOLS.map((t) => (
            <button
              key={t.format}
              type="button"
              aria-label={t.label}
              title={t.label}
              // Keep the textarea's selection: don't take focus on press.
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => format(t.format)}
              className="flex size-8 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
            >
              {t.icon}
            </button>
          ))}
        </div>
      )}
      <textarea
        ref={ref}
        defaultValue={notes}
        aria-label="Notes"
        placeholder="Write something…"
        onBlur={(e) => {
          if (e.target.value !== notes) onSave(e.target.value)
        }}
        className="field-sizing-content min-h-16 w-full resize-none bg-transparent text-sm leading-relaxed outline-none placeholder:text-muted"
      />
    </div>
  )
}
