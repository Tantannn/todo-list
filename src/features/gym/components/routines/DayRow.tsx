import { MoreHorizontal, Play } from 'lucide-react'
import type { RoutineDay } from '../../types'
import type { DragHandle } from '../exercise-card/SortableList'

type Props = {
  readonly day: RoutineDay
  readonly handle: DragHandle
  /** Open in the right panel: highlighted like a selected task. */
  readonly selected: boolean
  readonly onOpen: () => void
  readonly onStart: () => void
  readonly onMenu: (x: number, y: number) => void
}

/** Task-row anatomy: handle, round action where the checkbox sits (Start), title + meta, "⋯", detail line. */
export const DayRow = ({ day, handle, selected, onOpen, onStart, onMenu }: Props) => {
  const count = day.exercises.length
  const summary = day.exercises.map((e) => e.name).join(' · ')
  return (
    <div
      onContextMenu={(e) => {
        e.preventDefault()
        onMenu(e.clientX, e.clientY)
      }}
      className={`group rounded-lg ${selected ? 'bg-surface-2' : 'hover:bg-surface-2/60'}`}
    >
      <div className="flex items-center">
        {handle}
        <button
          type="button"
          onClick={onStart}
          aria-label={`Start ${day.name}`}
          title="Start workout"
          className="flex size-11 shrink-0 items-center justify-center pointer-fine:size-9"
        >
          <span className="flex size-[18px] items-center justify-center rounded-full border-[1.5px] border-accent text-accent transition-colors group-hover:bg-accent group-hover:text-white">
            <Play className="ml-px size-2.5 fill-current" aria-hidden />
          </span>
        </button>
        <button
          type="button"
          onClick={onOpen}
          aria-current={selected ? 'true' : undefined}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-accent pointer-fine:min-h-9"
        >
          <span className="min-w-0 flex-1 truncate">{day.name}</span>
          <span className="shrink-0 text-xs text-muted tabular-nums">
            {count === 0 ? 'Empty' : `${count} exercise${count === 1 ? '' : 's'}`}
          </span>
        </button>
        <button
          type="button"
          aria-haspopup="menu"
          aria-label={`More actions for ${day.name}`}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            onMenu(r.right, r.bottom)
          }}
          className="flex size-9 shrink-0 items-center justify-center text-muted opacity-0 group-hover:opacity-100 hover:text-fg focus-visible:opacity-100 pointer-coarse:opacity-100 pointer-fine:size-7"
        >
          <MoreHorizontal className="size-4" aria-hidden />
        </button>
      </div>
      {summary && <p className="-mt-1 truncate pr-2 pb-1.5 pl-16 pointer-fine:pl-14 text-xs text-muted">{summary}</p>}
    </div>
  )
}
