import type { Subtask } from '../../types'
import { PriorityCheckbox } from '../PriorityCheckbox'

type Props = {
  readonly id: string
  readonly subtasks: readonly Subtask[]
  readonly onChange: (next: Subtask[]) => void
}

export const RowSubtasks = ({ id, subtasks, onChange }: Props) => (
  <ul id={id} className="pl-10">
    {subtasks.map((s) => (
      <li key={s.id} className="flex items-center">
        <PriorityCheckbox
          checked={s.isCompleted}
          priority="none"
          label={`Complete subtask ${s.title}`}
          onToggle={() =>
            onChange(subtasks.map((x) => (x.id === s.id ? { ...x, isCompleted: !x.isCompleted } : x)))
          }
        />
        <span className={`min-w-0 flex-1 truncate text-sm ${s.isCompleted ? 'text-muted line-through' : ''}`}>
          {s.title}
        </span>
      </li>
    ))}
  </ul>
)
