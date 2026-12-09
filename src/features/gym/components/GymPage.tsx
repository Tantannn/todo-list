import { Menu } from 'lucide-react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useUid } from '@/features/auth'
import { getActiveSession, setActiveSession } from '../activeSessionStore'
import { startSession, type SessionSource } from '../sessionLogic'
import type { GymTab } from '../types'
import { WeightSettings } from './WeightSettings'
import { HistoryPanel } from './HistoryPanel'
import { RoutinesPanel } from './routines/RoutinesPanel'
import { WorkoutPanel } from './WorkoutPanel'

const TABS = [
  { id: 'workout', label: 'Workout' },
  { id: 'routines', label: 'Routines' },
  { id: 'history', label: 'History' },
] as const satisfies readonly { id: GymTab; label: string }[]

export type GymLocation = { readonly routineId?: string; readonly dayId?: string }

type Props = {
  readonly tab: GymTab
  readonly location: GymLocation
  readonly onNavigate: (tab: GymTab, location?: GymLocation) => void
  readonly onMenu: () => void
}

export const GymPage = ({ tab, location, onNavigate, onMenu }: Props) => {
  const uid = useUid()

  const start = (source: SessionSource | null) => {
    if (getActiveSession(uid) && !confirm('A workout is already in progress. Discard it and start a new one?')) {
      onNavigate('workout')
      return
    }
    setActiveSession(uid, startSession(source))
    onNavigate('workout')
  }

  const panel = (() => {
    switch (tab) {
      case 'workout':
        return <WorkoutPanel onStart={start} onFinished={() => onNavigate('history')} />
      case 'routines':
        return (
          <RoutinesPanel
            routineId={location.routineId}
            dayId={location.dayId}
            onOpen={(routineId, dayId) => onNavigate('routines', { routineId, dayId })}
            onStart={start}
          />
        )
      case 'history':
        return <HistoryPanel />
    }
  })()

  return (
    <MotionConfig reducedMotion="user">
      <section className="pt-safe flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-1 px-2 py-2">
          <button
            type="button"
            onClick={onMenu}
            aria-label="Toggle sidebar"
            className="flex size-11 items-center justify-center rounded-lg hover:bg-surface-2"
          >
            <Menu className="size-5" aria-hidden />
          </button>
          <h1 className="flex-1 text-xl font-semibold">Gym</h1>
          <WeightSettings />
        </header>
        <div className="mx-auto w-full max-w-2xl px-2 lg:px-4">
          <nav aria-label="Gym sections" className="inline-flex rounded-lg bg-surface-2 p-0.5">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-current={tab === t.id ? 'page' : undefined}
                onClick={() => onNavigate(t.id)}
                className={`relative h-9 rounded-md px-4 text-sm font-medium transition-colors ${tab === t.id ? 'text-fg' : 'text-muted hover:text-fg'}`}
              >
                {tab === t.id && (
                  <motion.span
                    layoutId="gym-tab-indicator"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                    className="absolute inset-0 rounded-md bg-surface shadow-sm"
                  />
                )}
                <span className="relative">{t.label}</span>
              </button>
            ))}
          </nav>
        </div>
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-2xl px-2 pt-3 pb-8 lg:px-4">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.15 }}
              >
                {panel}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>
    </MotionConfig>
  )
}
