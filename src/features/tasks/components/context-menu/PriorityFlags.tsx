import { Flag } from 'lucide-react'
import type { Priority } from '../../types'
import { PRIORITY_TEXT } from '../constants'

// TickTick order: high → none.
const FLAGS = [
  { value: 'high', label: 'High priority' },
  { value: 'medium', label: 'Medium priority' },
  { value: 'low', label: 'Low priority' },
  { value: 'none', label: 'No priority' },
] as const satisfies readonly { value: Priority; label: string }[]

type Props = { readonly value: Priority; readonly onSelect: (p: Priority) => void }

export const PriorityFlags = ({ value, onSelect }: Props) => (
  <div className="flex justify-between px-1">
    {FLAGS.map((f) => (
      <button
        key={f.value}
        type="button"
        role="menuitemradio"
        aria-checked={value === f.value}
        aria-label={f.label}
        title={f.label}
        tabIndex={-1}
        onClick={() => onSelect(f.value)}
        className={`flex size-9 items-center justify-center rounded-md outline-none hover:bg-surface-2 focus:bg-surface-2 ${value === f.value ? 'bg-surface-2' : ''} ${PRIORITY_TEXT[f.value]}`}
      >
        <Flag className="size-5" fill={f.value === 'none' ? 'none' : 'currentColor'} aria-hidden />
      </button>
    ))}
  </div>
)
