import { Check, X } from 'lucide-react'
import type { Priority, TaskStatus } from '../types'
import { PRIORITY_TEXT } from './constants'

type Props = {
  readonly status: TaskStatus
  readonly priority: Priority
  readonly label: string
  readonly onToggle: () => void
}

/** 44px tap target (36px with a mouse) around the box; color = priority. Won't Do shows an X. */
export const PriorityCheckbox = ({ status, priority, label, onToggle }: Props) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={status !== 'open'}
    aria-label={label}
    onClick={onToggle}
    className={`flex size-11 shrink-0 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-accent pointer-fine:size-9 ${status === 'wontDo' ? 'text-muted' : PRIORITY_TEXT[priority]}`}
  >
    <span
      className={`flex size-5 items-center justify-center rounded border-2 border-current pointer-fine:size-4 pointer-fine:border-[1.5px] ${status !== 'open' ? 'bg-current' : ''}`}
    >
      {status === 'completed' && <Check className="size-3.5 text-surface pointer-fine:size-3" strokeWidth={3} aria-hidden />}
      {status === 'wontDo' && <X className="size-3.5 text-surface pointer-fine:size-3" strokeWidth={3} aria-hidden />}
    </span>
  </button>
)
