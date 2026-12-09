import { Menu } from 'lucide-react'
import type { GymTab } from '../types'
import { HistoryPanel } from './HistoryPanel'
import { TemplatesPanel } from './templates/TemplatesPanel'
import { WorkoutPanel } from './WorkoutPanel'

const TABS = [
  { id: 'workout', label: 'Workout' },
  { id: 'templates', label: 'Templates' },
  { id: 'history', label: 'History' },
] as const satisfies readonly { id: GymTab; label: string }[]

type Props = {
  readonly tab: GymTab
  readonly templateId: string | undefined
  readonly onNavigate: (tab: GymTab, templateId?: string) => void
  readonly onMenu: () => void
}

export const GymPage = ({ tab, templateId, onNavigate, onMenu }: Props) => {
  const panel = (() => {
    switch (tab) {
      case 'workout':
        return <WorkoutPanel onFinished={() => onNavigate('history')} />
      case 'templates':
        return <TemplatesPanel editingId={templateId} onEdit={(id) => onNavigate('templates', id)} />
      case 'history':
        return <HistoryPanel />
    }
  })()

  return (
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
      </header>
      <nav aria-label="Gym sections" className="flex gap-1 px-2 lg:px-4">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => onNavigate(t.id)}
            className={`h-11 flex-1 rounded-lg text-sm ${tab === t.id ? 'bg-surface-2 font-medium text-accent' : 'text-muted'}`}
          >
            {t.label}
          </button>
        ))}
      </nav>
      <div className="mx-auto w-full max-w-2xl flex-1 overflow-y-auto px-2 pt-3 lg:px-4">{panel}</div>
    </section>
  )
}
