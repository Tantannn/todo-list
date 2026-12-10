import { Menu, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { toDayKey } from '@/core/dates'
import { useUid } from '@/features/auth'
import { fromDayKey, lastNDays } from '../habitLogic'
import { deleteHabit, updateHabit } from '../habitRepo'
import { dayProgress } from '../habitStats'
import type { Habit } from '../types'
import { useHabits } from '../useHabits'
import { HabitDetail } from './detail/HabitDetail'
import { HabitDialog } from './form/HabitDialog'
import { HabitList } from './list/HabitList'
import type { HabitActions } from './list/HabitMenu'
import { WeekStrip } from './list/WeekStrip'
import { NoteDialog } from './NoteDialog'

type Props = {
  readonly selectedId: string | undefined
  readonly onSelect: (id: string | null) => void
  readonly onMenu: () => void
}

type Dialog =
  | { readonly kind: 'create' }
  | { readonly kind: 'edit'; readonly id: string }
  | { readonly kind: 'note'; readonly id: string; readonly dayKey: string }

const ICON_BUTTON = 'flex size-11 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg pointer-fine:size-9'

export const HabitsPage = ({ selectedId, onSelect, onMenu }: Props) => {
  const uid = useUid()
  const habits = useHabits()
  // Phone-local day; recomputed every render so it rolls over on the next re-render.
  const todayKey = toDayKey(new Date())
  const [pickedDay, setPickedDay] = useState<string | null>(null)
  const [showArchived, setShowArchived] = useState(false)
  const [dialog, setDialog] = useState<Dialog | null>(null)

  const all = habits.data ?? []
  const active = all.filter((h) => !h.archived)
  const visible = showArchived ? all.filter((h) => h.archived) : active
  const selected = all.find((h) => h.id === selectedId)
  const dialogHabit = dialog && dialog.kind !== 'create' ? all.find((h) => h.id === dialog.id) : undefined
  const week = lastNDays(todayKey, 7)
  // A picked day falls back to today once it scrolls out of the 7-day window.
  const dayKey = pickedDay && week.includes(pickedDay) ? pickedDay : todayKey

  const actions: HabitActions = {
    edit: (h) => setDialog({ kind: 'edit', id: h.id }),
    toggleArchive: (h) => {
      if (!h.archived && !confirm(`Archive "${h.name}"?`)) return
      updateHabit(uid, h.id, { archived: !h.archived })
    },
    remove: (h) => {
      if (!confirm(`Delete "${h.name}" and all its check-ins? This can't be undone.`)) return
      if (h.id === selectedId) onSelect(null)
      deleteHabit(uid, h.id)
    },
  }
  const completed = (h: Habit, day: string) => h.autoLog && setDialog({ kind: 'note', id: h.id, dayKey: day })

  const body = (() => {
    if (habits.isPending) return <p className="p-4 text-muted">Loading habits...</p>
    if (habits.isError) return <p className="p-4 text-danger">Could not load habits.</p>
    if (visible.length === 0)
      return <p className="p-4 text-center text-muted">{showArchived ? 'No archived habits.' : 'No habits yet. Tap + to add one.'}</p>
    return (
      <HabitList
        habits={visible}
        dayKey={dayKey}
        todayKey={todayKey}
        selectedId={selectedId}
        actions={actions}
        onOpen={onSelect}
        onCompleted={(h) => completed(h, dayKey)}
      />
    )
  })()

  return (
    <>
      <section className="pt-safe flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-1 px-2 py-2">
          <button type="button" onClick={onMenu} aria-label="Toggle sidebar" className={`${ICON_BUTTON} lg:hidden`}>
            <Menu className="size-5" aria-hidden />
          </button>
          <h1 className="flex-1 px-2 text-xl font-semibold">Habits</h1>
          <button
            type="button"
            aria-pressed={showArchived}
            onClick={() => setShowArchived((v) => !v)}
            className="h-11 rounded-lg px-3 text-sm text-muted hover:bg-surface-2 pointer-fine:h-9"
          >
            {showArchived ? 'Show active' : 'Show archived'}
          </button>
          <button type="button" aria-label="New habit" onClick={() => setDialog({ kind: 'create' })} className={ICON_BUTTON}>
            <Plus className="size-5" aria-hidden />
          </button>
        </header>
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-2 pb-6 lg:px-4">
          {!showArchived && (
            <WeekStrip days={week} todayKey={todayKey} selected={dayKey} progressFor={(d) => dayProgress(active, d, todayKey)} onSelect={setPickedDay} />
          )}
          {dayKey !== todayKey && (
            <button
              type="button"
              onClick={() => setPickedDay(null)}
              className="flex items-center gap-1 self-start rounded-lg px-2 py-1 text-xs text-muted hover:bg-surface-2"
            >
              Checking in for {fromDayKey(dayKey).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              <span className="sr-only">, back to today</span>
              <X className="size-3" aria-hidden />
            </button>
          )}
          {body}
        </div>
      </section>

      {selected && (
        <aside
          role="dialog"
          aria-label={`${selected.name} details`}
          onKeyDown={(e) => e.key === 'Escape' && onSelect(null)}
          className="pt-safe pb-safe fixed inset-0 z-20 bg-surface lg:static lg:z-auto lg:w-[26rem] lg:shrink-0 lg:border-l lg:border-line"
        >
          <HabitDetail
            key={selected.id}
            habit={selected}
            todayKey={todayKey}
            dayKey={dayKey}
            actions={actions}
            onCompleted={(day) => completed(selected, day)}
            onClose={() => onSelect(null)}
          />
        </aside>
      )}

      {dialog?.kind === 'create' && <HabitDialog habit={null} todayKey={todayKey} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'edit' && dialogHabit && <HabitDialog habit={dialogHabit} todayKey={todayKey} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'note' && dialogHabit && <NoteDialog habit={dialogHabit} dayKey={dialog.dayKey} onClose={() => setDialog(null)} />}
    </>
  )
}
