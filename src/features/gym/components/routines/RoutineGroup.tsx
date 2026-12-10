import { ListPlus, Pencil, Trash2 } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { useUid } from '@/features/auth'
import { MENU_ICON, MenuItem, MenuSection, PopupMenu } from '@/features/tasks'
import { deleteRoutine, updateRoutine } from '../../data/gymRepo'
import { newDay, nextDayName, reorderById } from '../../routines/routineLogic'
import type { Routine, RoutineDay } from '../../types'
import { SortableList } from '../exercise-card/SortableList'
import { DayRow } from './DayRow'
import { NameQuickAdd } from './NameQuickAdd'
import { RoutineHeader } from './RoutineHeader'

type Props = {
  readonly routine: Routine
  readonly handle: ReactNode
  /** Day open in the right panel, if it belongs to this routine. */
  readonly selectedDayId: string | undefined
  readonly collapsed: boolean
  readonly onCollapse: (collapsed: boolean) => void
  readonly onOpenDay: (dayId: string) => void
  readonly onStart: (day: RoutineDay) => void
}

type Menu =
  | { readonly kind: 'routine'; readonly x: number; readonly y: number }
  | { readonly kind: 'day'; readonly day: RoutineDay; readonly x: number; readonly y: number }

export const RoutineGroup = ({ routine, handle, selectedDayId, collapsed, onCollapse, onOpenDay, onStart }: Props) => {
  const uid = useUid()
  const listId = useId()
  const [addingDay, setAddingDay] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [menu, setMenu] = useState<Menu | null>(null)

  const saveDays = (days: RoutineDay[]) => updateRoutine(uid, routine.id, { days })
  const openAddDay = () => {
    onCollapse(false)
    setAddingDay(true)
  }
  const removeRoutine = () => {
    if (confirm(`Delete routine "${routine.name}"?`)) deleteRoutine(uid, routine.id)
  }
  const removeDay = (day: RoutineDay) => {
    if (confirm(`Delete day "${day.name}"?`)) saveDays(routine.days.filter((d) => d.id !== day.id))
  }
  const run = (action: () => void) => () => {
    setMenu(null)
    action()
  }

  return (
    <section aria-label={routine.name}>
      <RoutineHeader
        handle={handle}
        name={routine.name}
        dayCount={routine.days.length}
        collapsed={collapsed}
        controlsId={listId}
        onToggle={() => onCollapse(!collapsed)}
        onAddDay={openAddDay}
        onMenu={(x, y) => setMenu({ kind: 'routine', x, y })}
        menuOpen={menu?.kind === 'routine'}
        rename={
          renaming
            ? { onSave: (name) => updateRoutine(uid, routine.id, { name }), onDone: () => setRenaming(false) }
            : null
        }
      />
      {addingDay && (
        <NameQuickAdd
          label={`New day in ${routine.name}`}
          placeholder={`Add day, e.g. ${nextDayName(routine.days)}`}
          onAdd={(name) => saveDays([...routine.days, newDay(name)])}
          onClose={() => setAddingDay(false)}
        />
      )}
      {!collapsed && (
        <div id={listId}>
          {routine.days.length === 0 && !addingDay && <p className="px-2 py-2 text-sm text-muted">No days yet.</p>}
          <SortableList
            items={routine.days}
            label={`${routine.name} days`}
            className=""
            animation="none"
            onReorder={(activeId, overId) => saveDays(reorderById(routine.days, activeId, overId))}
            renderItem={(day, _i, handle) => (
              <DayRow
                day={day}
                handle={handle}
                selected={day.id === selectedDayId}
                onOpen={() => onOpenDay(day.id)}
                onStart={() => onStart(day)}
                onMenu={(x, y) => setMenu({ kind: 'day', day, x, y })}
              />
            )}
          />
        </div>
      )}

      {menu?.kind === 'routine' && (
        <PopupMenu x={menu.x} y={menu.y} label={`${routine.name} options`} onClose={() => setMenu(null)}>
          <MenuSection>
            <MenuItem icon={<Pencil className={MENU_ICON} aria-hidden />} onSelect={run(() => setRenaming(true))}>
              Rename
            </MenuItem>
            <MenuItem icon={<ListPlus className={MENU_ICON} aria-hidden />} onSelect={run(openAddDay)}>
              Add Day
            </MenuItem>
            <MenuItem icon={<Trash2 className="size-4 shrink-0" aria-hidden />} danger onSelect={run(removeRoutine)}>
              Delete
            </MenuItem>
          </MenuSection>
        </PopupMenu>
      )}
      {menu?.kind === 'day' && (
        <PopupMenu x={menu.x} y={menu.y} label={`${menu.day.name} options`} onClose={() => setMenu(null)}>
          <MenuSection>
            <MenuItem
              icon={<Pencil className={MENU_ICON} aria-hidden />}
              onSelect={run(() => onOpenDay(menu.day.id))}
            >
              Edit
            </MenuItem>
            <MenuItem
              icon={<Trash2 className="size-4 shrink-0" aria-hidden />}
              danger
              onSelect={run(() => removeDay(menu.day))}
            >
              Delete
            </MenuItem>
          </MenuSection>
        </PopupMenu>
      )}
    </section>
  )
}
