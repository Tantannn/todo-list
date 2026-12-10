import { SECTION_LABELS } from '../../habitLogic'
import { HABIT_SECTIONS, type Habit } from '../../types'
import type { HabitActions } from './HabitMenu'
import { HabitRow } from './HabitRow'

type Props = {
  readonly habits: readonly Habit[]
  readonly dayKey: string
  readonly todayKey: string
  readonly selectedId: string | undefined
  readonly actions: HabitActions
  readonly onOpen: (id: string) => void
  readonly onCompleted: (habit: Habit) => void
}

/** Rows grouped by section; headings only once more than one section is in use. */
export const HabitList = ({ habits, dayKey, todayKey, selectedId, actions, onOpen, onCompleted }: Props) => {
  const groups = HABIT_SECTIONS.map((section) => ({ section, items: habits.filter((h) => h.section === section) })).filter(
    (g) => g.items.length > 0,
  )
  const showHeadings = groups.length > 1

  return (
    <div className="flex flex-col gap-4">
      {groups.map(({ section, items }) => (
        <section key={section} aria-label={showHeadings ? undefined : 'Habits'}>
          {showHeadings && <h2 className="mb-2 px-1 text-xs font-semibold tracking-wide text-muted uppercase">{SECTION_LABELS[section]}</h2>}
          <ul className="flex flex-col gap-2">
            {items.map((h) => (
              <HabitRow
                key={h.id}
                habit={h}
                dayKey={dayKey}
                todayKey={todayKey}
                selected={h.id === selectedId}
                actions={actions}
                onOpen={() => onOpen(h.id)}
                onCompleted={() => onCompleted(h)}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
