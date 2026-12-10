import { Archive, ArchiveRestore, ArrowLeft, Pencil } from 'lucide-react'
import { useState } from 'react'
import { useUid } from '@/features/auth'
import { currentStreak, describeFrequency } from '../../habitLogic'
import { setCheckIn } from '../../habitRepo'
import { monthOf, monthStats } from '../../habitStats'
import type { Habit } from '../../types'
import { HabitIcon } from '../HabitIcon'
import type { HabitActions } from '../list/HabitMenu'
import { HabitLog } from './HabitLog'
import { MonthCalendar } from './MonthCalendar'
import { StatTiles } from './StatTiles'

type Props = {
  readonly habit: Habit
  readonly todayKey: string
  readonly dayKey: string
  readonly actions: HabitActions
  readonly onCompleted: (dayKey: string) => void
  readonly onClose: () => void
}

const ICON_BUTTON = 'flex size-11 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg pointer-fine:size-9'

/** Stats, month calendar and notes for one habit. Parent keys it by habit id, so state resets per habit. */
export const HabitDetail = ({ habit, todayKey, dayKey, actions, onCompleted, onClose }: Props) => {
  const uid = useUid()
  const [month, setMonth] = useState(monthOf(dayKey))
  const stats = monthStats(habit, month, todayKey)

  const toggle = (key: string) => {
    const checking = !habit.checkIns.includes(key)
    setCheckIn(uid, habit, key, checking)
    if (checking) onCompleted(key)
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-2 px-2 py-2">
        <button type="button" onClick={onClose} aria-label="Close habit details" className={ICON_BUTTON}>
          <ArrowLeft className="size-5" aria-hidden />
        </button>
        <HabitIcon habit={habit} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold">{habit.name}</h2>
          <p className="truncate text-xs text-muted">{describeFrequency(habit.frequency)}</p>
        </div>
        <button type="button" aria-label={`Edit ${habit.name}`} onClick={() => actions.edit(habit)} className={ICON_BUTTON}>
          <Pencil className="size-4" aria-hidden />
        </button>
        <button
          type="button"
          aria-label={`${habit.archived ? 'Unarchive' : 'Archive'} ${habit.name}`}
          onClick={() => actions.toggleArchive(habit)}
          className={ICON_BUTTON}
        >
          {habit.archived ? <ArchiveRestore className="size-4" aria-hidden /> : <Archive className="size-4" aria-hidden />}
        </button>
      </header>
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-3 pb-6">
        <StatTiles
          monthCheckIns={stats.checkIns}
          totalCheckIns={habit.checkIns.length}
          monthRatePct={stats.ratePct}
          streak={currentStreak(habit, todayKey)}
          goalDays={habit.goalDays}
        />
        <MonthCalendar habit={habit} month={month} todayKey={todayKey} onMonthChange={setMonth} onToggle={toggle} />
        <HabitLog habit={habit} month={month} dayKey={dayKey} />
      </div>
    </div>
  )
}
