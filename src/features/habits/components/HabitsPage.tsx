import { Menu } from 'lucide-react'
import { useState } from 'react'
import { toDayKey } from '@/core/dates'
import { useHabits } from '../useHabits'
import { AddHabitForm } from './AddHabitForm'
import { HabitRow } from './HabitRow'

type Props = {
  readonly onMenu: () => void
}

export const HabitsPage = ({ onMenu }: Props) => {
  const habits = useHabits()
  const [showArchived, setShowArchived] = useState(false)
  // Phone-local day; recomputed every render so it rolls over on the next re-render.
  const todayKey = toDayKey(new Date())

  const visible = (habits.data ?? []).filter((h) => h.archived === showArchived)

  const body = (() => {
    if (habits.isPending) return <p className="p-4 text-muted">Loading habits...</p>
    if (habits.isError) return <p className="p-4 text-danger">Could not load habits.</p>
    if (visible.length === 0)
      return (
        <p className="p-4 text-center text-muted">
          {showArchived ? 'No archived habits.' : 'No habits yet. Add one above.'}
        </p>
      )
    return (
      <ul className="flex flex-col gap-2">
        {visible.map((h) => (
          <HabitRow key={h.id} habit={h} todayKey={todayKey} />
        ))}
      </ul>
    )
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
        <h1 className="flex-1 text-xl font-semibold">Habits</h1>
        <button
          type="button"
          aria-pressed={showArchived}
          onClick={() => setShowArchived((v) => !v)}
          className="h-11 rounded-lg px-3 text-sm text-muted hover:bg-surface-2"
        >
          {showArchived ? 'Show active' : 'Show archived'}
        </button>
      </header>
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-3 overflow-y-auto px-2 pt-3 pb-6 lg:px-4">
        {!showArchived && <AddHabitForm />}
        {body}
      </div>
    </section>
  )
}
