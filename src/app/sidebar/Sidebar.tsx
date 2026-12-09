import { Link } from '@tanstack/react-router'
import {
  Archive,
  Calendar,
  ChevronDown,
  ChevronRight,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  CircleSlash,
  Dumbbell,
  Flame,
  Hash,
  Inbox,
  LogOut,
  Moon,
  Plus,
  Settings,
  Sun,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import { signOut } from 'firebase/auth'
import { useState } from 'react'
import { auth } from '@/core/firebase'
import { useTheme } from '@/core/useTheme'
import { listsHiddenFromSmart, sidebarLists, useLists, type TaskList } from '@/features/lists'
import { filterForView, useTagCounts, useTasks, type SmartView } from '@/features/tasks'
import { EditListDialog } from './EditListDialog'
import { ListGroup } from './ListGroup'
import { useListActions } from './useListActions'

type SmartLink = { view: SmartView; label: string; icon: LucideIcon }

const TOP_VIEWS = [
  { view: 'inbox', label: 'Inbox', icon: Inbox },
  { view: 'today', label: 'Today', icon: CalendarDays },
  { view: 'week', label: 'Next 7 Days', icon: CalendarRange },
] as const satisfies readonly SmartLink[]

// TickTick keeps closed/deleted tasks at the bottom, without counts.
const CLOSED_VIEWS = [
  { view: 'completed', label: 'Completed', icon: CheckCircle2 },
  { view: 'wontDo', label: "Won't Do", icon: CircleSlash },
  { view: 'trash', label: 'Trash', icon: Trash2 },
] as const satisfies readonly SmartLink[]

const ITEM =
  'flex h-11 items-center gap-3 rounded-lg px-3 text-sm pointer-fine:h-9 hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-accent'
const ACTIVE_CLASS = 'bg-surface-2 font-medium text-accent'
const ACTIVE = { className: ACTIVE_CLASS }

export const Sidebar = ({ onNavigate }: { readonly onNavigate: () => void }) => {
  const { theme, toggle } = useTheme()
  const listActions = useListActions()
  const tasks = useTasks().data ?? []
  const lists = useLists().data ?? []
  const tags = useTagCounts()
  const [adding, setAdding] = useState(false)
  const [showArchived, setShowArchived] = useState(false)
  const groups = sidebarLists(lists)
  const hiddenLists = listsHiddenFromSmart(lists)
  const listCount = (l: TaskList) => filterForView(tasks, { kind: 'list', listId: l.id }).length

  const count = (n: number) => (n > 0 ? <span className="ml-auto text-xs text-muted">{n}</span> : null)

  return (
    <nav aria-label="Main" className="pt-safe pb-safe flex h-full flex-col gap-1 overflow-y-auto p-2">
      {TOP_VIEWS.map(({ view, label, icon: Icon }) => (
        <Link
          key={view}
          to="/view/$view"
          params={{ view }}
          onClick={onNavigate}
          className={ITEM}
          activeProps={ACTIVE}
        >
          <Icon className="size-5" aria-hidden />
          {label}
          {count(filterForView(tasks, { kind: 'smart', view }, { hiddenLists }).length)}
        </Link>
      ))}
      <ListGroup lists={groups.pinned} count={listCount} onNavigate={onNavigate} itemClass={ITEM} activeClass={ACTIVE_CLASS} />

      <Link
        to="/gym"
        search={{ tab: 'workout' }}
        onClick={onNavigate}
        className={ITEM}
        activeProps={ACTIVE}
      >
        <Dumbbell className="size-5" aria-hidden />
        Gym
      </Link>
      <Link to="/habits" onClick={onNavigate} className={ITEM} activeProps={ACTIVE}>
        <Flame className="size-5" aria-hidden />
        Habits
      </Link>
      <Link to="/calendar" onClick={onNavigate} className={ITEM} activeProps={ACTIVE}>
        <Calendar className="size-5" aria-hidden />
        Calendar
      </Link>

      <h2 className="mt-4 px-3 text-xs font-semibold tracking-wide text-muted uppercase">Lists</h2>
      <ListGroup lists={groups.regular} count={listCount} onNavigate={onNavigate} itemClass={ITEM} activeClass={ACTIVE_CLASS} />
      <button type="button" onClick={() => setAdding(true)} className={`${ITEM} text-muted`}>
        <Plus className="size-5" aria-hidden /> Add List
      </button>
      {adding && <EditListDialog list={null} onSave={listActions.create} onClose={() => setAdding(false)} />}
      {groups.archived.length > 0 && (
        <>
          <button
            type="button"
            aria-expanded={showArchived}
            onClick={() => setShowArchived(!showArchived)}
            className={`${ITEM} text-muted`}
          >
            <Archive className="size-5" aria-hidden />
            <span className="flex-1 text-left">Archived Lists</span>
            {showArchived ? <ChevronDown className="size-4" aria-hidden /> : <ChevronRight className="size-4" aria-hidden />}
          </button>
          {showArchived && (
            <div className="pl-3">
              <ListGroup lists={groups.archived} count={listCount} onNavigate={onNavigate} itemClass={ITEM} activeClass={ACTIVE_CLASS} />
            </div>
          )}
        </>
      )}

      {tags.length > 0 && (
        <h2 className="mt-4 px-3 text-xs font-semibold tracking-wide text-muted uppercase">Tags</h2>
      )}
      {tags.map(({ tag, count: n }) => (
        <Link key={tag} to="/tag/$tag" params={{ tag }} onClick={onNavigate} className={ITEM} activeProps={ACTIVE}>
          <Hash className="size-5" aria-hidden />
          <span className="truncate">{tag}</span>
          {count(n)}
        </Link>
      ))}

      <div className="mt-4 border-t border-line pt-2">
        {CLOSED_VIEWS.map(({ view, label, icon: Icon }) => (
          <Link key={view} to="/view/$view" params={{ view }} onClick={onNavigate} className={ITEM} activeProps={ACTIVE}>
            <Icon className="size-5" aria-hidden />
            {label}
          </Link>
        ))}
      </div>

      <Link to="/settings" onClick={onNavigate} className={`${ITEM} mt-auto`} activeProps={ACTIVE}>
        <Settings className="size-5" aria-hidden />
        Settings
      </Link>
      <div className="flex gap-1 border-t border-line pt-2">
        <button type="button" onClick={toggle} className={`${ITEM} flex-1`}>
          {theme === 'dark' ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
        <button
          type="button"
          onClick={() => signOut(auth)}
          aria-label="Sign out"
          className={`${ITEM} text-muted`}
        >
          <LogOut className="size-5" aria-hidden />
        </button>
      </div>
    </nav>
  )
}
