import { Check } from 'lucide-react'
import type { Priority } from '../types'
import { PRIORITY_TEXT } from './constants'

type Props = {
  readonly checked: boolean
  readonly priority: Priority
  readonly label: string
  readonly onToggle: () => void
}

/** 44px tap target around an 20px box; color = priority. */
export const PriorityCheckbox = ({ checked, priority, label, onToggle }: Props) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={checked}
    aria-label={label}
    onClick={onToggle}
    className={`flex size-11 shrink-0 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-accent ${PRIORITY_TEXT[priority]}`}
  >
    <span
      className={`flex size-5 items-center justify-center rounded-md border-2 border-current ${checked ? 'bg-current' : ''}`}
    >
      {checked && <Check className="size-3.5 text-surface" strokeWidth={3} aria-hidden />}
    </span>
  </button>
)
