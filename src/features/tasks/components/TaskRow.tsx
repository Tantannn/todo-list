import { Repeat, ListChecks } from 'lucide-react'
import { dueDayKey, formatDue, toDayKey } from '@/core/dates'
import type { Task } from '../types'
import { PriorityCheckbox } from './PriorityCheckbox'

type Props = {
  readonly task: Task
  readonly selected: boolean
  readonly onToggle: (task: Task) => void
  readonly onOpen: (id: string) => void
}

export const TaskRow = ({ task, selected, onToggle, onOpen }: Props) => {
  const overdue = !task.isCompleted && task.dueDate !== null && dueDayKey(task.dueDate) < toDayKey(new Date())
  const doneSubtasks = task.subtasks.filter((s) => s.isCompleted).length

  return (
    <li
      className={`flex items-center rounded-lg pr-2 ${selected ? 'bg-surface-2' : 'hover:bg-surface-2/60'}`}
    >
      <PriorityCheckbox
        checked={task.isCompleted}
        priority={task.priority}
        label={`Complete ${task.title}`}
        onToggle={() => onToggle(task)}
      />
      <button
        type="button"
        onClick={() => onOpen(task.id)}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span className={`min-w-0 flex-1 truncate ${task.isCompleted ? 'text-muted line-through' : ''}`}>
          {task.title}
        </span>
        {task.subtasks.length > 0 && (
          <span className="flex items-center gap-0.5 text-xs text-muted">
            <ListChecks className="size-3.5" aria-hidden />
            {doneSubtasks}/{task.subtasks.length}
          </span>
        )}
        {task.rrule && <Repeat className="size-3.5 text-muted" aria-label="Repeats" />}
        {task.dueDate && (
          <span className={`shrink-0 text-xs ${overdue ? 'text-danger' : 'text-accent'}`}>
            {formatDue(task.dueDate)}
          </span>
        )}
      </button>
    </li>
  )
}
