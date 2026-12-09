import { Archive, ArchiveRestore, Copy, Pencil, Pin, PinOff, Share2, Trash2 } from 'lucide-react'
import type { TaskList } from '@/features/lists'
import { MENU_ICON, MenuItem, MenuSection, PopupMenu } from '@/features/tasks'

export type ListMenuActions = {
  readonly onEdit: () => void
  readonly onPin: (pinned: boolean) => void
  readonly onDuplicate: () => void
  readonly onArchive: (archived: boolean) => void
  readonly onDelete: () => void
}

type Props = {
  readonly list: TaskList
  readonly x: number
  readonly y: number
  readonly onClose: () => void
  readonly actions: ListMenuActions
}

/** TickTick sidebar list menu: Edit, Pin, Duplicate, Share, Archive, Delete. */
export const ListMenu = ({ list, x, y, onClose, actions }: Props) => {
  const run = (action: () => void) => () => {
    onClose()
    action()
  }

  return (
    <PopupMenu x={x} y={y} label={`${list.name} options`} onClose={onClose}>
      <MenuSection>
        <MenuItem icon={<Pencil className={MENU_ICON} aria-hidden />} onSelect={run(actions.onEdit)}>
          Edit
        </MenuItem>
        {!list.archived && (
          <MenuItem
            icon={list.pinned ? <PinOff className={MENU_ICON} aria-hidden /> : <Pin className={MENU_ICON} aria-hidden />}
            onSelect={run(() => actions.onPin(!list.pinned))}
          >
            {list.pinned ? 'Unpin' : 'Pin'}
          </MenuItem>
        )}
        <MenuItem icon={<Copy className={MENU_ICON} aria-hidden />} onSelect={run(actions.onDuplicate)}>
          Duplicate
        </MenuItem>
        <MenuItem icon={<Share2 className={MENU_ICON} aria-hidden />} onSelect={null}>
          Share
        </MenuItem>
        <MenuItem
          icon={list.archived ? <ArchiveRestore className={MENU_ICON} aria-hidden /> : <Archive className={MENU_ICON} aria-hidden />}
          onSelect={run(() => actions.onArchive(!list.archived))}
        >
          {list.archived ? 'Unarchive' : 'Archive'}
        </MenuItem>
      </MenuSection>
      <MenuSection>
        <MenuItem icon={<Trash2 className="size-4 shrink-0" aria-hidden />} danger onSelect={run(actions.onDelete)}>
          Delete
        </MenuItem>
      </MenuSection>
    </PopupMenu>
  )
}
