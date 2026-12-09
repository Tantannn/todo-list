import { Link } from '@tanstack/react-router'
import {
  Calendar,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Dumbbell,
  Flame,
  Hash,
  Inbox,
  LogOut,
  Moon,
  Plus,
  Settings,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import { signOut } from 'firebase/auth'
import { useState, type FormEvent } from 'react'
import { auth } from '@/core/firebase'
import { useTheme } from '@/core/useTheme'
import { useUid } from '@/features/auth'
import { createList, LIST_COLORS, useLists } from '@/features/lists'
import { filterForView, useTagCounts, useTasks, type SmartView } from '@/features/tasks'

const SMART_VIEWS = [
  { view: 'inbox', label: 'Inbox', icon: Inbox },
  { view: 'today', label: 'Today', icon: CalendarDays },
  { view: 'week', label: 'Next 7 Days', icon: CalendarRange },
  { view: 'completed', label: 'Completed', icon: CheckCircle2 },
] as const satisfies readonly { view: SmartView; label: string; icon: LucideIcon }[]

const ITEM =
  'flex h-11 items-center gap-3 rounded-lg px-3 text-sm hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-accent'
const ACTIVE = { className: 'bg-surface-2 font-medium text-accent' }

export const Sidebar = ({ onNavigate }: { readonly onNavigate: () => void }) => {
  const uid = useUid()
  const { theme, toggle } = useTheme()
  const tasks = useTasks().data ?? []
  const lists = useLists().data ?? []
  const tags = useTagCounts()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')

  const addList = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (trimmed) createList(uid, trimmed, LIST_COLORS[lists.length % LIST_COLORS.length])
    setName('')
    setAdding(false)
  }

  const count = (n: number) => (n > 0 ? <span className="ml-auto text-xs text-muted">{n}</span> : null)

  return (
    <nav aria-label="Main" className="pt-safe pb-safe flex h-full flex-col gap-1 overflow-y-auto p-2">
      {SMART_VIEWS.map(({ view, label, icon: Icon }) => (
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
          {view !== 'completed' && count(filterForView(tasks, { kind: 'smart', view }).length)}
        </Link>
      ))}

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
      {lists.map((l) => (
        <Link
          key={l.id}
          to="/list/$listId"
          params={{ listId: l.id }}
          onClick={onNavigate}
          className={ITEM}
          activeProps={ACTIVE}
        >
          {/* list color is user data, so it's a computed inline style */}
          <span className="size-3 rounded-full" style={{ background: l.color }} aria-hidden />
          <span className="truncate">{l.name}</span>
          {count(filterForView(tasks, { kind: 'list', listId: l.id }).length)}
        </Link>
      ))}
      {adding ? (
        <form onSubmit={addList}>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={addList}
            onKeyDown={(e) => e.key === 'Escape' && setAdding(false)}
            placeholder="List name"
            aria-label="New list name"
            className="h-11 w-full rounded-lg border border-accent bg-bg px-3 text-sm outline-none"
          />
        </form>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className={`${ITEM} text-muted`}>
          <Plus className="size-5" aria-hidden /> Add List
        </button>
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
