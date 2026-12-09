import { useState } from 'react'
import type { TaskList } from '@/features/lists'
import { EditListDialog } from './EditListDialog'
import { ListMenu } from './ListMenu'
import { ListNavItem } from './ListNavItem'
import { useListActions } from './useListActions'

type Props = {
  readonly lists: readonly TaskList[]
  readonly count: (list: TaskList) => number
  readonly onNavigate: () => void
  readonly itemClass: string
  readonly activeClass: string
}

type MenuState = { readonly id: string; readonly x: number; readonly y: number }

/** A run of sidebar list rows with their "⋯" menu and Edit dialog. */
export const ListGroup = ({ lists, count, onNavigate, itemClass, activeClass }: Props) => {
  const actions = useListActions()
  const [menu, setMenu] = useState<MenuState | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const menuList = menu ? lists.find((l) => l.id === menu.id) : undefined
  const editing = editingId ? lists.find((l) => l.id === editingId) : undefined

  return (
    <>
      {lists.map((l) => (
        <ListNavItem
          key={l.id}
          list={l}
          count={count(l)}
          menuOpen={menu?.id === l.id}
          onMenu={(x, y) => setMenu({ id: l.id, x, y })}
          onNavigate={onNavigate}
          itemClass={itemClass}
          activeClass={activeClass}
        />
      ))}
      {menu && menuList && (
        <ListMenu
          list={menuList}
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
          actions={{
            onEdit: () => setEditingId(menuList.id),
            onPin: (pinned) => actions.setPinned(menuList, pinned),
            onDuplicate: () => actions.duplicate(menuList),
            onArchive: (archived) => actions.setArchived(menuList, archived),
            onDelete: () => actions.remove(menuList),
          }}
        />
      )}
      {editing && (
        <EditListDialog list={editing} onSave={(settings) => actions.save(editing, settings)} onClose={() => setEditingId(null)} />
      )}
    </>
  )
}
