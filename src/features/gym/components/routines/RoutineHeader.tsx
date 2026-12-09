import { ChevronDown, ChevronRight, MoreHorizontal, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { InlineTitle } from '@/features/tasks'

type Rename = {
  readonly onSave: (name: string) => void
  readonly onDone: () => void
}

type Props = {
  /** Drag handle for reordering routines. */
  readonly handle: ReactNode
  readonly name: string
  readonly dayCount: number
  readonly collapsed: boolean
  readonly controlsId: string
  readonly onToggle: () => void
  readonly onAddDay: () => void
  readonly onMenu: (x: number, y: number) => void
  /** Keeps the hover actions visible while this routine's menu is open. */
  readonly menuOpen: boolean
  readonly rename: Rename | null
}

const ACTION =
  'flex size-7 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:size-10'

/** Same look as a task section header: "+" and "⋯" appear on hover/focus (always on touch screens). */
export const RoutineHeader = (props: Props) => {
  const { handle, name, dayCount, collapsed, controlsId, onToggle, onAddDay, onMenu, menuOpen, rename } = props
  if (rename) {
    return (
      <div className="flex min-h-9 items-center pr-1">
        <InlineTitle title={name} label="Routine name" onSave={rename.onSave} onDone={rename.onDone} />
      </div>
    )
  }

  return (
    <div className="group flex min-h-9 items-center gap-0.5 pr-1">
      {handle}
      <h2 className="min-w-0">
        <button
          type="button"
          aria-expanded={!collapsed}
          aria-controls={controlsId}
          onClick={onToggle}
          className="flex h-9 max-w-full items-center gap-1 rounded-md px-1 text-sm font-semibold hover:bg-surface-2/60 focus-visible:outline-2 focus-visible:outline-accent"
        >
          {collapsed ? (
            <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
          ) : (
            <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden />
          )}
          <span className="truncate">{name}</span>
          <span className="font-normal text-muted">{dayCount}</span>
        </button>
      </h2>
      <div
        className={`flex items-center transition-opacity group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 ${menuOpen ? 'opacity-100' : 'opacity-0'}`}
      >
        <button type="button" aria-label={`Add day to ${name}`} title="Add day" onClick={onAddDay} className={ACTION}>
          <Plus className="size-4" aria-hidden />
        </button>
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label={`${name} options`}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            onMenu(r.left, r.bottom + 4)
          }}
          className={ACTION}
        >
          <MoreHorizontal className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  )
}
