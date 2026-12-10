import { ChevronDown, ChevronRight, ListTree, MoreHorizontal, Repeat, StickyNote } from 'lucide-react'
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type Ref } from 'react'
import { dueDayKey, formatDue, toDayKey } from '@/core/dates'
import type { ChildIndex } from '../../tree/taskTree'
import type { Task, TaskPatch } from '../../types'
import { PriorityCheckbox } from '../PriorityCheckbox'
import { InlineTitle } from '../InlineTitle'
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

/** What every row in a view renders against; nested subtask rows get the same one. */
export type RowContext = {
  readonly selectedId: string | undefined
  readonly editingId: string | null
  readonly subtasksOf: ChildIndex
  /** "Show Details": first line of the notes under the title. */
  readonly showDetails: boolean
}

type Props = {
  readonly task: Task
  readonly ctx: RowContext
  /** Absent when the list isn't manually orderable (e.g. Completed). */
  readonly sortable: RowSortable | undefined
  readonly ref?: Ref<HTMLLIElement>
  readonly actions: RowActions
}

export const TaskRow = ({ task, ctx, sortable, ref, actions }: Props) => {
  const subtasksId = useId()
  const refocusTitle = useRef(false)
  const [expanded, setExpanded] = useState(true)
  const longPress = useLongPress((x, y) => actions.onMenu(task.id, x, y))

  const selected = task.id === ctx.selectedId
  const editing = task.id === ctx.editingId
  const subtasks = ctx.subtasksOf.get(task.id) ?? []
  const overdue = task.status === 'open' && task.dueDate !== null && dueDayKey(task.dueDate) < toDayKey(new Date())
  const detail = ctx.showDetails ? task.notes.trim().split('\n')[0] : ''

  // Rows nest (subtasks), so handled keys/events stop here instead of reaching the parent row.
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement) return
    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.stopPropagation()
      if (!sortable) return
      e.preventDefault()
      actions.onMove(task.id, e.key === 'ArrowUp' ? -1 : 1)
      return
    }
    if (e.key === 'F2') {
      e.preventDefault()
      e.stopPropagation()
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
        e.stopPropagation()
        actions.onMenu(task.id, e.clientX, e.clientY)
      }}
      className={`rounded-lg ${sortable?.dragging ? 'relative z-10 opacity-70' : ''}`}
    >
      <div
        {...longPress}
        className={`flex items-center rounded-lg ${selected ? 'bg-surface-2' : 'hover:bg-surface-2/60'}`}
      >
        {sortable?.handle}
        {task.kind === 'note' ? (
          <span className="flex size-11 shrink-0 items-center justify-center text-muted pointer-fine:size-9">
            <StickyNote className="size-4" aria-label="Note" />
          </span>
        ) : (
          <PriorityCheckbox
            status={task.status}
            priority={task.priority}
            label={`Complete ${task.title}`}
            onToggle={() => actions.onToggle(task)}
          />
        )}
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
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-accent pointer-fine:min-h-9"
          >
            <span className={`min-w-0 flex-1 truncate ${task.status === 'open' ? '' : 'text-muted'} ${task.status === 'completed' ? 'line-through' : ''}`}>
              {task.title}
            </span>
            <TagChips tags={task.tags} />
            {subtasks.length > 0 && <ListTree className="size-3.5 shrink-0 text-muted" aria-label="Has subtasks" />}
            {task.rrule && <Repeat className="size-3.5 text-muted" aria-label="Repeats" />}
            {task.dueDate && (
              <span className={`shrink-0 text-xs ${overdue ? 'text-danger' : 'text-accent'}`}>
                {formatDue(task.dueDate)}
              </span>
            )}
          </button>
        )}
        {subtasks.length > 0 && (
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={subtasksId}
            aria-label={expanded ? 'Hide subtasks' : 'Show subtasks'}
            onClick={() => setExpanded(!expanded)}
            className="flex size-9 shrink-0 items-center justify-center text-muted pointer-fine:size-7"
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
          className="flex size-9 shrink-0 items-center justify-center text-muted hover:text-fg pointer-fine:size-7"
        >
          <MoreHorizontal className="size-4" aria-hidden />
        </button>
      </div>
      {detail && <p className="truncate pb-1 pl-11 text-xs text-muted">{detail}</p>}
      {expanded && subtasks.length > 0 && (
        <ul id={subtasksId} aria-label={`Subtasks of ${task.title}`} className="pl-6">
          {subtasks.map((t) => (
            <TaskRow key={t.id} task={t} ctx={ctx} sortable={undefined} actions={actions} />
          ))}
        </ul>
      )}
    </li>
  )
}
