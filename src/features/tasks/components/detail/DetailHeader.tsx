import { ArrowLeft, CalendarDays, Flag, Repeat, StickyNote } from 'lucide-react'
import { useState } from 'react'
import { dueDayKey, formatDueLong, toDayKey } from '@/core/dates'
import { PRIORITY_TEXT } from '../constants'
import { PriorityFlags } from '../context-menu/PriorityFlags'
import { MenuSection, PopupMenu } from '../menu/PopupMenu'
import { PriorityCheckbox } from '../PriorityCheckbox'
import type { Task, TaskPatch } from '../../types'
import { DuePopover } from './DuePopover'

type Props = {
  readonly task: Task
  readonly onSave: (patch: TaskPatch) => void
  readonly onToggle: () => void
  readonly onClose: () => void
}

type Open = { readonly kind: 'due' | 'priority'; readonly x: number; readonly y: number } | null

const ICON_BUTTON =
  'flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent'

/** TickTick top bar: [checkbox | due chip (+repeat)] ......... [priority flag]. */
export const DetailHeader = ({ task, onSave, onToggle, onClose }: Props) => {
  const [open, setOpen] = useState<Open>(null)
  const overdue = task.status === 'open' && task.dueDate !== null && dueDayKey(task.dueDate) < toDayKey(new Date())

  const openAt = (kind: 'due' | 'priority', el: HTMLElement, alignRight = false) => {
    const r = el.getBoundingClientRect()
    setOpen({ kind, x: alignRight ? r.right : r.left, y: r.bottom + 4 })
  }

  const back = (
    <button type="button" onClick={onClose} aria-label="Close details" className={`${ICON_BUTTON} lg:hidden`}>
      <ArrowLeft className="size-5" aria-hidden />
    </button>
  )

  // Notes have no completion, date or priority.
  if (task.kind === 'note')
    return (
      <header className="flex h-12 items-center gap-2 border-b border-line px-2">
        {back}
        <StickyNote className="ml-2 size-4 text-muted" aria-hidden />
        <span className="text-sm text-muted">Note</span>
      </header>
    )

  return (
    <header className="flex h-12 items-center gap-1 border-b border-line px-2">
      {back}
      <PriorityCheckbox status={task.status} priority={task.priority} label={`Complete ${task.title}`} onToggle={onToggle} />
      <span className="h-4 w-px bg-line" aria-hidden />
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open?.kind === 'due'}
        onClick={(e) => openAt('due', e.currentTarget)}
        className={`flex h-9 min-w-0 items-center gap-1.5 rounded-md px-2 text-sm hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-accent ${
          task.dueDate ? (overdue ? 'text-danger' : 'text-accent') : 'text-muted'
        }`}
      >
        <CalendarDays className="size-4 shrink-0" aria-hidden />
        <span className="truncate">{task.dueDate ? formatDueLong(task.dueDate) : 'Due date'}</span>
        {task.rrule && <Repeat className="size-3.5 shrink-0 text-muted" aria-label="Repeats" />}
      </button>
      <span className="flex-1" />
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open?.kind === 'priority'}
        aria-label={`Priority: ${task.priority}`}
        title="Priority"
        onClick={(e) => openAt('priority', e.currentTarget, true)}
        className={`${ICON_BUTTON} ${PRIORITY_TEXT[task.priority]}`}
      >
        <Flag className="size-5" fill={task.priority === 'none' ? 'none' : 'currentColor'} aria-hidden />
      </button>

      {open?.kind === 'due' && <DuePopover task={task} x={open.x} y={open.y} onSave={onSave} onClose={() => setOpen(null)} />}
      {open?.kind === 'priority' && (
        <PopupMenu x={open.x} y={open.y} label="Priority" onClose={() => setOpen(null)}>
          <MenuSection label="Priority">
            <PriorityFlags
              value={task.priority}
              onSelect={(priority) => {
                setOpen(null)
                onSave({ priority })
              }}
            />
          </MenuSection>
        </PopupMenu>
      )}
    </header>
  )
}
