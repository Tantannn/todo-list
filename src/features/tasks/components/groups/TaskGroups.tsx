import { ChevronDown, ChevronRight } from 'lucide-react'
import { useId, useState } from 'react'
import { useUid } from '@/features/auth'
import { completionPatch, groupTasks } from '../../taskLogic'
import { keyboardSlot, slotFromDrop, sortOrderForMove } from '../../taskOrder'
import { updateTask, writeSortOrders } from '../../taskRepo'
import type { Task } from '../../types'
import { TaskContextMenu } from '../context-menu/TaskContextMenu'
import { TaskRow, type RowActions } from '../row/TaskRow'
import { SortableGroup } from './SortableGroup'
import { useCollapsedGroups } from './useCollapsedGroups'

type Props = {
  readonly tasks: readonly Task[]
  /** Completed view is a flat list; others are grouped by due date and manually orderable. */
  readonly grouped: boolean
  readonly selectedId: string | undefined
  readonly onOpen: (id: string) => void
}

type MenuState = { readonly id: string; readonly x: number; readonly y: number }

export const TaskGroups = ({ tasks, grouped, selectedId, onOpen }: Props) => {
  const uid = useUid()
  const baseId = useId()
  const [menu, setMenu] = useState<MenuState | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const collapse = useCollapsedGroups()

  const groups = grouped ? groupTasks(tasks) : [{ id: 'all', label: '', tasks: [...tasks] }]
  const menuTask = menu ? tasks.find((t) => t.id === menu.id) : undefined

  const moveTo = (groupId: string, id: string, slot: number) => {
    const ordered = groups.find((g) => g.id === groupId)?.tasks ?? []
    const result = sortOrderForMove(ordered, id, slot)
    switch (result.kind) {
      case 'noop':
        return
      case 'single':
        return updateTask(uid, id, { sortOrder: result.sortOrder })
      case 'respace':
        return writeSortOrders(uid, result.writes)
    }
  }

  const actionsFor = (groupId: string, ordered: readonly Task[]): RowActions => ({
    onToggle: (task) => updateTask(uid, task.id, completionPatch(task)),
    onOpen,
    onMenu: (id, x, y) => setMenu({ id, x, y }),
    onRename: setEditingId,
    onSave: (id, patch) => updateTask(uid, id, patch),
    onMove: (id, dir) => moveTo(groupId, id, keyboardSlot(ordered, id, dir)),
  })

  return (
    <div className="space-y-4">
      {groups.map((g) => {
        const listId = `${baseId}-${g.id}`
        const collapsed = g.label !== '' && collapse.isCollapsed(g.id)
        const actions = actionsFor(g.id, g.tasks)
        return (
          <section key={g.id} aria-label={g.label || 'Tasks'}>
            {g.label && (
              <h2>
                <button
                  type="button"
                  aria-expanded={!collapsed}
                  aria-controls={listId}
                  onClick={() => collapse.toggle(g.id)}
                  className="flex h-8 w-full items-center gap-1 rounded-md px-1 text-xs font-semibold tracking-wide text-muted uppercase hover:bg-surface-2/60"
                >
                  {collapsed ? (
                    <ChevronRight className="size-4" aria-hidden />
                  ) : (
                    <ChevronDown className="size-4" aria-hidden />
                  )}
                  {g.label} <span className="font-normal">{g.tasks.length}</span>
                </button>
              </h2>
            )}
            {!collapsed && (
              <ul id={listId}>
                {grouped ? (
                  <SortableGroup
                    tasks={g.tasks}
                    selectedId={selectedId}
                    editingId={editingId}
                    actions={actions}
                    onDrop={(id, from, to) => moveTo(g.id, id, slotFromDrop(from, to))}
                  />
                ) : (
                  g.tasks.map((t) => (
                    <TaskRow
                      key={t.id}
                      task={t}
                      selected={t.id === selectedId}
                      editing={t.id === editingId}
                      sortable={undefined}
                      actions={actions}
                    />
                  ))
                )}
              </ul>
            )}
          </section>
        )
      })}
      {menu && menuTask && (
        <TaskContextMenu
          task={menuTask}
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
          onRename={setEditingId}
        />
      )}
    </div>
  )
}
