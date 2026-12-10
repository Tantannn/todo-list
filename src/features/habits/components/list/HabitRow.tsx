import { Flame, MoreHorizontal, Zap } from 'lucide-react'
import { useState } from 'react'
import { currentStreak, dayStatus } from '../../habitLogic'
import type { Habit } from '../../types'
import { HabitIcon } from '../HabitIcon'
import { CheckButton } from './CheckButton'
import { HabitMenu, type HabitActions } from './HabitMenu'

type Props = {
  readonly habit: Habit
  readonly dayKey: string
  readonly todayKey: string
  readonly selected: boolean
  readonly actions: HabitActions
  readonly onOpen: () => void
  readonly onCompleted: () => void
}

/** Opens the detail panel; right-click or "⋯" opens the menu; the round button checks in for the picked day. */
export const HabitRow = ({ habit, dayKey, todayKey, selected, actions, onOpen, onCompleted }: Props) => {
  const [menu, setMenu] = useState<{ readonly x: number; readonly y: number } | null>(null)
  const goal = habit.goal

  return (
    <li
      onContextMenu={(e) => {
        e.preventDefault()
        setMenu({ x: e.clientX, y: e.clientY })
      }}
      className={`group flex items-center gap-1 rounded-xl border bg-surface pr-2 ${selected ? 'border-accent' : 'border-transparent'} ${habit.archived ? 'opacity-60' : ''}`}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-current={selected ? 'true' : undefined}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-3 text-left focus-visible:outline-2 focus-visible:outline-accent"
      >
        <HabitIcon habit={habit} size="md" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{habit.name}</span>
          <span className="flex gap-3 text-xs text-muted">
            <span className="flex items-center gap-0.5">
              <Zap className="size-3 text-accent" aria-hidden />
              {habit.checkIns.length} days<span className="sr-only"> total</span>
            </span>
            <span className="flex items-center gap-0.5">
              <Flame className="size-3 text-prio-medium" aria-hidden />
              {currentStreak(habit, todayKey)} day streak
            </span>
            {goal.kind === 'amount' && (
              <span>
                {habit.amounts[dayKey] ?? 0}/{goal.target} {goal.unit}
              </span>
            )}
          </span>
        </span>
      </button>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={menu !== null}
        aria-label={`${habit.name} options`}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setMenu({ x: r.right, y: r.bottom + 4 })
        }}
        className="flex size-11 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg pointer-fine:size-9 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus-visible:opacity-100 pointer-fine:aria-expanded:opacity-100"
      >
        <MoreHorizontal className="size-5" aria-hidden />
      </button>
      <CheckButton habit={habit} dayKey={dayKey} status={dayStatus(habit, dayKey, todayKey)} onCompleted={onCompleted} />
      {menu && <HabitMenu habit={habit} x={menu.x} y={menu.y} actions={actions} onClose={() => setMenu(null)} />}
    </li>
  )
}
