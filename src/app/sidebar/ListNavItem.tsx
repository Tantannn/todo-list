import { Link } from '@tanstack/react-router'
import { List, MoreHorizontal } from 'lucide-react'
import type { TaskList } from '@/features/lists'

type Props = {
  readonly list: TaskList
  readonly count: number
  readonly menuOpen: boolean
  readonly onMenu: (x: number, y: number) => void
  readonly onNavigate: () => void
  readonly itemClass: string
  readonly activeClass: string
}

/** Sidebar list row: icon/emoji, name, color dot, count; "⋯" replaces the count on hover (TickTick). */
export const ListNavItem = ({ list, count, menuOpen, onMenu, onNavigate, itemClass, activeClass }: Props) => (
  <div
    className="group relative"
    onContextMenu={(e) => {
      e.preventDefault()
      onMenu(e.clientX, e.clientY)
    }}
  >
    <Link
      to="/list/$listId"
      params={{ listId: list.id }}
      onClick={onNavigate}
      className={`${itemClass} pr-10`}
      activeProps={{ className: activeClass }}
    >
      {list.emoji ? (
        <span className="flex size-5 items-center justify-center" aria-hidden>
          {list.emoji}
        </span>
      ) : (
        <List className="size-5" aria-hidden />
      )}
      <span className="min-w-0 flex-1 truncate">{list.name}</span>
      {/* List color is user data, so it's a computed inline style. */}
      {list.color && <span className="size-2 shrink-0 rounded-full" style={{ background: list.color }} aria-hidden />}
      {count > 0 && (
        <span className={`w-5 text-right text-xs text-muted group-hover:invisible pointer-coarse:invisible ${menuOpen ? 'invisible' : ''}`}>
          {count}
        </span>
      )}
    </Link>
    <button
      type="button"
      aria-haspopup="menu"
      aria-expanded={menuOpen}
      aria-label={`${list.name} options`}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        onMenu(r.left, r.bottom + 4)
      }}
      className={`absolute top-1/2 right-1 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-fg focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-accent group-hover:opacity-100 pointer-coarse:opacity-100 ${menuOpen ? 'opacity-100' : 'opacity-0'}`}
    >
      <MoreHorizontal className="size-4" aria-hidden />
    </button>
  </div>
)
