import { Link } from '@tanstack/react-router'
import { signOut } from 'firebase/auth'
import { Calendar, Dumbbell, Flame, LogOut, Moon, Settings, SquareCheckBig, Sun } from 'lucide-react'
import { auth } from '@/core/firebase'
import { useTheme } from '@/core/useTheme'
import { useAuthState } from '@/features/auth'
import { SyncButton } from './SyncButton'
import { useIsTaskSection } from './useIsTaskSection'

const ITEM =
  'flex size-11 items-center justify-center rounded-lg text-muted pointer-fine:size-10 hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent'
const ACTIVE_CLASS = 'bg-surface-2 text-accent hover:text-accent'
const ACTIVE = { className: ACTIVE_CLASS }

const Avatar = () => {
  const state = useAuthState()
  if (state.status !== 'signedIn') return null
  const { photoURL, displayName, email } = state.user
  const name = displayName ?? email ?? ''
  if (photoURL) {
    // Google-hosted avatars 403 when a referrer is sent.
    return <img src={photoURL} alt={name} title={name} referrerPolicy="no-referrer" className="size-9 rounded-lg object-cover" />
  }
  return (
    <span title={name} className="flex size-9 items-center justify-center rounded-lg bg-accent text-sm font-semibold text-white">
      {name.charAt(0).toUpperCase() || '?'}
    </span>
  )
}

/** Narrow icon rail for switching app sections; the list panel sits beside it. */
export const NavRail = ({ onNavigate }: { readonly onNavigate: () => void }) => {
  const { theme, toggle } = useTheme()
  const inTasks = useIsTaskSection()

  return (
    <nav aria-label="Sections" className="pt-safe pb-safe flex h-full w-14 shrink-0 flex-col items-center gap-1 border-r border-line bg-bg py-2">
      <div className="mb-2">
        <Avatar />
      </div>
      <Link
        to="/view/$view"
        params={{ view: 'inbox' }}
        onClick={onNavigate}
        aria-label="Tasks"
        title="Tasks"
        aria-current={inTasks ? 'page' : undefined}
        className={`${ITEM} ${inTasks ? ACTIVE_CLASS : ''}`}
      >
        <SquareCheckBig className="size-5" aria-hidden />
      </Link>
      <Link to="/calendar" onClick={onNavigate} aria-label="Calendar" title="Calendar" className={ITEM} activeProps={ACTIVE}>
        <Calendar className="size-5" aria-hidden />
      </Link>
      <Link to="/habits" onClick={onNavigate} aria-label="Habits" title="Habits" className={ITEM} activeProps={ACTIVE}>
        <Flame className="size-5" aria-hidden />
      </Link>
      <Link
        to="/gym"
        search={{ tab: 'workout' }}
        onClick={onNavigate}
        aria-label="Gym"
        title="Gym"
        className={ITEM}
        activeProps={ACTIVE}
      >
        <Dumbbell className="size-5" aria-hidden />
      </Link>

      <div className="mt-auto flex flex-col items-center gap-1">
        <SyncButton className={ITEM} />
        <button
          type="button"
          onClick={toggle}
          aria-label={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          className={ITEM}
        >
          {theme === 'dark' ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
        </button>
        <Link to="/settings" onClick={onNavigate} aria-label="Settings" title="Settings" className={ITEM} activeProps={ACTIVE}>
          <Settings className="size-5" aria-hidden />
        </Link>
        <button type="button" onClick={() => signOut(auth)} aria-label="Sign out" title="Sign out" className={ITEM}>
          <LogOut className="size-5" aria-hidden />
        </button>
      </div>
    </nav>
  )
}
