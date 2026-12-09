import { ChevronDown, ChevronRight, MoreHorizontal, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { InlineTitle } from '../InlineTitle'

export type HeaderRename = {
  readonly onSave: (name: string) => void
  readonly onDone: () => void
}

type Props = {
  /** Drag handle when sections can be reordered; null otherwise. */
  readonly handle: ReactNode
  readonly label: string
  readonly count: number
  readonly collapsed: boolean
  readonly controlsId: string
  readonly onToggle: () => void
  /** Null when tasks can't be added to this group (e.g. Overdue). */
  readonly onAdd: (() => void) | null
  /** Null hides "⋯" (date groups have no menu). */
  readonly onMenu: ((x: number, y: number) => void) | null
  /** Keeps the hover actions visible while this group's menu is open. */
  readonly menuOpen: boolean
  readonly rename: HeaderRename | null
}

const ACTION =
  'flex size-7 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:size-10'

/** TickTick-style header: "+" and "⋯" appear on hover/focus (always on touch screens). */
export const GroupHeader = ({ handle, label, count, collapsed, controlsId, onToggle, onAdd, onMenu, menuOpen, rename }: Props) => (
  <div className="group flex min-h-9 items-center gap-0.5 pr-1">
    {!rename && handle}
    {rename ? (
      <InlineTitle title={label} label="Section name" onSave={rename.onSave} onDone={rename.onDone} />
    ) : (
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
          <span className="truncate">{label}</span>
          <span className="font-normal text-muted">{count}</span>
        </button>
      </h2>
    )}
    {!rename && (
      <div
        className={`flex items-center transition-opacity group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 ${menuOpen ? 'opacity-100' : 'opacity-0'}`}
      >
        {onAdd && (
          <button type="button" aria-label={`Add task to ${label}`} title="Add task" onClick={onAdd} className={ACTION}>
            <Plus className="size-4" aria-hidden />
          </button>
        )}
        {onMenu && (
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={`${label} options`}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect()
              onMenu(r.left, r.bottom + 4)
            }}
            className={ACTION}
          >
            <MoreHorizontal className="size-4" aria-hidden />
          </button>
        )}
      </div>
    )}
  </div>
)
