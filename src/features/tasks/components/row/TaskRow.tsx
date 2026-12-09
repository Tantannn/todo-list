import { ChevronDown, ChevronRight, ListChecks, MoreHorizontal, Repeat } from 'lucide-react'
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type Ref } from 'react'
import { dueDayKey, formatDue, toDayKey } from '@/core/dates'
import type { Task, TaskPatch } from '../../types'
import { PriorityCheckbox } from '../PriorityCheckbox'
import { InlineTitle } from './InlineTitle'
import { RowSubtasks } from './RowSubtasks'
import { TagChips } from './TagChips'
import { useLongPress } from './useLongPress'

/** Present when the list is manually orderable; built by the groups' sortable wrapper. */
export type RowSortable = {
  readonly style: CSSProperties
  readonly dragging: boolean
  readonly handle: ReactNode
}

export type RowActions = {
  readonly onToggle: (task: Task) => void
  readonly onOpen: (id: string) => void
  readonly onMenu: (id: string, x: number, y: number) => void
  readonly onRename: (id: string | null) => void
  readonly onSave: (id: string, patch: TaskPatch) => void
  readonly onMove: (id: string, dir: -1 | 1) => void
}

type Props = {
  readonly task: Task
  readonly selected: boolean
  readonly editing: boolean
  /** Absent when the list isn't manually orderable (e.g. Completed). */
  readonly sortable: RowSortable | undefined
  readonly ref?: Ref<HTMLLIElement>
  readonly actions: RowActions
}

export const TaskRow = ({ task, selected, editing, sortable, ref, actions }: Props) => {
  const subtasksId = useId()
  const refocusTitle = useRef(false)
  const [expanded, setExpanded] = useState(false)
  const longPress = useLongPress((x, y) => actions.onMenu(task.id, x, y))

  const overdue = !task.isCompleted && task.dueDate !== null && dueDayKey(task.dueDate) < toDayKey(new Date())
  const doneSubtasks = task.subtasks.filter((s) => s.isCompleted).length

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement) return
    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && sortable) {
      e.preventDefault()
      actions.onMove(task.id, e.key === 'ArrowUp' ? -1 : 1)
      return
    }
    if (e.key === 'F2') {
      e.preventDefault()
      actions.onRename(task.id)
    }
  }

  return (
    <li
      ref={ref}
      style={sortable?.style}
      onKeyDown={onKeyDown}
      onContextMenu={(e) => {
        e.preventDefault()
        actions.onMenu(task.id, e.clientX, e.clientY)
      }}
      className={`rounded-lg ${sortable?.dragging ? 'relative z-10 opacity-70' : ''}`}
    >
      <div
        {...longPress}
        className={`flex items-center rounded-lg ${selected ? 'bg-surface-2' : 'hover:bg-surface-2/60'}`}
      >
        {sortable?.handle}
        <PriorityCheckbox
          checked={task.isCompleted}
          priority={task.priority}
          label={`Complete ${task.title}`}
          onToggle={() => actions.onToggle(task)}
        />
        {editing ? (
          <InlineTitle
            title={task.title}
            onSave={(title) => actions.onSave(task.id, { title })}
            onDone={(refocus) => {
              refocusTitle.current = refocus
              actions.onRename(null)
            }}
          />
        ) : (
          <button
            type="button"
            ref={(el) => {
              if (!el || !refocusTitle.current) return
              refocusTitle.current = false
              el.focus()
            }}
            onClick={() => actions.onOpen(task.id)}
            onDoubleClick={() => actions.onRename(task.id)}
            aria-keyshortcuts="F2 Alt+ArrowUp Alt+ArrowDown"
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-accent"
          >
            <span className={`min-w-0 flex-1 truncate ${task.isCompleted ? 'text-muted line-through' : ''}`}>
              {task.title}
            </span>
            <TagChips tags={task.tags} />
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
        )}
        {task.subtasks.length > 0 && (
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={subtasksId}
            aria-label={expanded ? 'Hide subtasks' : 'Show subtasks'}
            onClick={() => setExpanded(!expanded)}
            className="flex size-9 shrink-0 items-center justify-center text-muted"
          >
            {expanded ? <ChevronDown className="size-4" aria-hidden /> : <ChevronRight className="size-4" aria-hidden />}
          </button>
        )}
        <button
          type="button"
          aria-haspopup="menu"
          aria-label={`More actions for ${task.title}`}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            actions.onMenu(task.id, r.right, r.bottom)
          }}
          className="flex size-9 shrink-0 items-center justify-center text-muted hover:text-fg"
        >
          <MoreHorizontal className="size-4" aria-hidden />
        </button>
      </div>
      {expanded && task.subtasks.length > 0 && (
        <RowSubtasks
          id={subtasksId}
          subtasks={task.subtasks}
          onChange={(subtasks) => actions.onSave(task.id, { subtasks })}
        />
      )}
    </li>
  )
}
