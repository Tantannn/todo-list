import { Archive, ArchiveRestore, Pencil, Trash2 } from 'lucide-react'
import { MENU_ICON, MenuItem, MenuSection, PopupMenu } from '@/features/tasks'
import type { Habit } from '../../types'

/** Row/detail commands; the page owns them so it can open the dialog or clear the selection. */
export type HabitActions = {
  readonly edit: (habit: Habit) => void
  readonly toggleArchive: (habit: Habit) => void
  readonly remove: (habit: Habit) => void
}

type Props = {
  readonly habit: Habit
  readonly x: number
  readonly y: number
  readonly actions: HabitActions
  readonly onClose: () => void
}

export const HabitMenu = ({ habit, x, y, actions, onClose }: Props) => {
  const run = (action: (h: Habit) => void) => () => {
    onClose()
    action(habit)
  }
  return (
    <PopupMenu x={x} y={y} label={`${habit.name} options`} onClose={onClose}>
      <MenuSection>
        <MenuItem icon={<Pencil className={MENU_ICON} aria-hidden />} onSelect={run(actions.edit)}>
          Edit
        </MenuItem>
        <MenuItem
          icon={habit.archived ? <ArchiveRestore className={MENU_ICON} aria-hidden /> : <Archive className={MENU_ICON} aria-hidden />}
          onSelect={run(actions.toggleArchive)}
        >
          {habit.archived ? 'Unarchive' : 'Archive'}
        </MenuItem>
      </MenuSection>
      <MenuSection>
        <MenuItem icon={<Trash2 className="size-4 shrink-0" aria-hidden />} danger onSelect={run(actions.remove)}>
          Delete
        </MenuItem>
      </MenuSection>
    </PopupMenu>
  )
}
