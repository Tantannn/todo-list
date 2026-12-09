import { FolderInput, List, ListEnd, ListStart, Pencil, Trash2 } from 'lucide-react'
import type { Section, TaskList } from '@/features/lists'
import { MENU_ICON, MenuItem, MenuSection, MenuSubmenu, PopupMenu } from '../menu/PopupMenu'

export type SectionMenuActions = {
  readonly onRename: () => void
  readonly onAddAbove: () => void
  readonly onAddBelow: () => void
  readonly onMoveTo: (target: TaskList) => void
  readonly onDelete: () => void
}

type Props = {
  readonly label: string
  /** null = "Not Sectioned": it can only add a section below itself. */
  readonly section: Section | null
  /** Lists the section can move to (the current one excluded). */
  readonly moveTargets: readonly TaskList[]
  readonly x: number
  readonly y: number
  readonly onClose: () => void
  readonly actions: SectionMenuActions
}

export const GroupMenu = ({ label, section, moveTargets, x, y, onClose, actions }: Props) => {
  const run = (action: () => void) => () => {
    onClose()
    action()
  }

  if (!section) {
    return (
      <PopupMenu x={x} y={y} label={`${label} options`} onClose={onClose}>
        <MenuItem icon={<ListEnd className={MENU_ICON} aria-hidden />} onSelect={run(actions.onAddBelow)}>
          Add Section
        </MenuItem>
      </PopupMenu>
    )
  }

  return (
    <PopupMenu x={x} y={y} label={`${label} options`} onClose={onClose}>
      <MenuSection>
        <MenuItem icon={<Pencil className={MENU_ICON} aria-hidden />} onSelect={run(actions.onRename)}>
          Rename
        </MenuItem>
        <MenuItem icon={<ListStart className={MENU_ICON} aria-hidden />} onSelect={run(actions.onAddAbove)}>
          Add Section Above
        </MenuItem>
        <MenuItem icon={<ListEnd className={MENU_ICON} aria-hidden />} onSelect={run(actions.onAddBelow)}>
          Add Section Below
        </MenuItem>
        {moveTargets.length > 0 && (
          <MenuSubmenu icon={<FolderInput className={MENU_ICON} aria-hidden />} label="Move to">
            {moveTargets.map((l) => (
              <MenuItem key={l.id} icon={<List className={MENU_ICON} aria-hidden />} onSelect={run(() => actions.onMoveTo(l))}>
                {l.name}
              </MenuItem>
            ))}
          </MenuSubmenu>
        )}
        <MenuItem icon={<Trash2 className="size-4 shrink-0" aria-hidden />} danger onSelect={run(actions.onDelete)}>
          Delete
        </MenuItem>
      </MenuSection>
    </PopupMenu>
  )
}
