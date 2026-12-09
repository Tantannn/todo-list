import { Fragment, useId, useState, type ReactNode } from 'react'
import { useUid } from '@/features/auth'
import { useLists } from '@/features/lists'
import { buildGroups, groupDefaults, type DisplayGroup, type GroupLayout } from '../../views/grouping'
import { sectionActions } from '../../views/sectionActions'
import { isActive } from '../../taskLogic'
import { keyboardSlot, slotFromDrop, sortOrderForMove } from '../../views/taskOrder'
import { toggleTask, updateTask, writeSortOrders } from '../../taskRepo'
import { indexChildren } from '../../tree/taskTree'
import type { Task, ViewKey } from '../../types'
import { TaskContextMenu } from '../context-menu/TaskContextMenu'
import { TaskRow, type RowActions, type RowContext } from '../row/TaskRow'
import { GroupHeader } from './GroupHeader'
import { GroupMenu } from './GroupMenu'
import { GroupQuickAdd } from './GroupQuickAdd'
import { SortableGroup } from './SortableGroup'
import { SectionDndContext, SortableSection } from './SortableSections'
import { useCollapsedGroups } from './useCollapsedGroups'
import { useTasks } from '../../useTasks'

type Props = {
  readonly tasks: readonly Task[]
  /** "Show Completed": shown as a flat group at the bottom (empty when hidden). */
  readonly completed: readonly Task[]
  readonly showDetails: boolean
  readonly view: ViewKey
  readonly layout: GroupLayout
  readonly selectedId: string | undefined
  readonly onOpen: (id: string) => void
  /** Section whose header is in rename mode; owned by the page so its "Add Section" can open one. */
  readonly renamingSection: string | null
  readonly onRenamingSection: (id: string | null) => void
}

type MenuState = { readonly id: string; readonly x: number; readonly y: number }

export const TaskGroups = (props: Props) => {
  const { tasks, completed, showDetails, view, layout, selectedId, onOpen, renamingSection, onRenamingSection } = props
  const uid = useUid()
  const baseId = useId()
  const allTasks = useTasks().data ?? []
  const lists = useLists().data ?? []
  const [taskMenu, setTaskMenu] = useState<MenuState | null>(null)
  const [groupMenu, setGroupMenu] = useState<MenuState | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [addingIn, setAddingIn] = useState<string | null>(null)
  const collapse = useCollapsedGroups()

  const groups = buildGroups(tasks, layout, completed)
  // Open subtasks nest under their parent row; completed ones only show in the detail panel.
  const ctx: RowContext = {
    selectedId,
    editingId,
    subtasksOf: indexChildren(allTasks.filter(isActive)),
    showDetails,
  }
  const list = layout.kind === 'sections' ? layout.list : null
  const sections = list ? sectionActions(uid, list, allTasks) : null
  // Section ids are unique, but "Not Sectioned" exists in every list: scope collapse state per list.
  const collapseKey = (g: DisplayGroup) => (list ? `${list.id}/${g.id}` : g.id)
  const menuTask = taskMenu ? allTasks.find((t) => t.id === taskMenu.id) : undefined
  const menuGroup = groupMenu ? groups.find((g) => g.id === groupMenu.id) : undefined
  const menuSection = menuGroup?.source.kind === 'section' ? menuGroup.source.section : null

  const moveTo = (group: DisplayGroup, id: string, slot: number) => {
    const result = sortOrderForMove(group.tasks, id, slot)
    switch (result.kind) {
      case 'noop':
        return
      case 'single':
        return updateTask(uid, id, { sortOrder: result.sortOrder })
      case 'respace':
        return writeSortOrders(uid, result.writes)
    }
  }

  const actionsFor = (group: DisplayGroup): RowActions => ({
    onToggle: (task) => toggleTask(uid, allTasks, task),
    onOpen,
    onMenu: (id, x, y) => setTaskMenu({ id, x, y }),
    onRename: setEditingId,
    onSave: (id, patch) => updateTask(uid, id, patch),
    onMove: (id, dir) => moveTo(group, id, keyboardSlot(group.tasks, id, dir)),
  })

  const openAdd = (g: DisplayGroup) => {
    if (collapse.isCollapsed(collapseKey(g))) collapse.toggle(collapseKey(g))
    setAddingIn(g.id)
  }

  /** Index in list.sections where a new section goes, relative to the menu's group. */
  const sectionIndex = (offset: 0 | 1) => {
    if (!list || !menuSection) return 0
    return list.sections.findIndex((s) => s.id === menuSection.id) + offset
  }

  const renderGroup = (g: DisplayGroup, handle: ReactNode) => {
        const listId = `${baseId}-${g.id}`
        const labelled = g.label !== ''
        const collapsed = labelled && collapse.isCollapsed(collapseKey(g))
        const defaults = groupDefaults(view, g.source)
        const section = g.source.kind === 'section' ? g.source.section : null
        return (
          <section aria-label={g.label || (g.source.kind === 'pinned' ? 'Pinned' : 'Tasks')}>
            {labelled && (
              <GroupHeader
                handle={handle}
                label={g.label}
                count={g.tasks.length}
                collapsed={collapsed}
                controlsId={listId}
                onToggle={() => collapse.toggle(collapseKey(g))}
                onAdd={defaults ? () => openAdd(g) : null}
                onMenu={g.source.kind === 'section' ? (x, y) => setGroupMenu({ id: g.id, x, y }) : null}
                menuOpen={groupMenu?.id === g.id}
                rename={
                  section && sections && renamingSection === section.id
                    ? { onSave: (name) => sections.rename(section.id, name), onDone: () => onRenamingSection(null) }
                    : null
                }
              />
            )}
            {addingIn === g.id && defaults && (
              <GroupQuickAdd
                label={g.label}
                defaults={defaults}
                topSortOrder={g.tasks[0]?.sortOrder}
                onClose={() => setAddingIn(null)}
              />
            )}
            {!collapsed && (
              <ul id={listId}>
                {g.source.kind === 'flat' || g.source.kind === 'completed' ? (
                  g.tasks.map((t) => <TaskRow key={t.id} task={t} ctx={ctx} sortable={undefined} actions={actionsFor(g)} />)
                ) : (
                  <SortableGroup
                    tasks={g.tasks}
                    ctx={ctx}
                    actions={actionsFor(g)}
                    onDrop={(id, from, to) => moveTo(g, id, slotFromDrop(from, to))}
                  />
                )}
              </ul>
            )}
          </section>
        )
  }

  // Only real sections drag; "Not Sectioned" stays first and date/priority groups have no order to change.
  const sectionIds = groups.flatMap((g) => (g.source.kind === 'section' && g.source.section ? [g.source.section.id] : []))

  return (
    <div className="space-y-3">
      <SectionDndContext ids={sectionIds} onReorder={(activeId, overId) => sections?.reorder(activeId, overId)}>
        {groups.map((g) =>
          g.source.kind === 'section' && g.source.section && sections ? (
            <SortableSection key={g.id} id={g.source.section.id} label={g.label}>
              {(handle) => renderGroup(g, handle)}
            </SortableSection>
          ) : (
            <Fragment key={g.id}>{renderGroup(g, null)}</Fragment>
          ),
        )}
      </SectionDndContext>
      {taskMenu && menuTask && (
        <TaskContextMenu
          task={menuTask}
          x={taskMenu.x}
          y={taskMenu.y}
          onClose={() => setTaskMenu(null)}
          onRename={setEditingId}
        />
      )}
      {groupMenu && menuGroup && sections && list && (
        <GroupMenu
          label={menuGroup.label}
          section={menuSection}
          moveTargets={lists.filter((l) => l.id !== list.id)}
          x={groupMenu.x}
          y={groupMenu.y}
          onClose={() => setGroupMenu(null)}
          actions={{
            onRename: () => menuSection && onRenamingSection(menuSection.id),
            onAddAbove: () => onRenamingSection(sections.add(sectionIndex(0))),
            onAddBelow: () => onRenamingSection(sections.add(sectionIndex(1))),
            onMoveTo: (target) => menuSection && sections.moveTo(menuSection, target),
            onDelete: () => menuSection && sections.remove(menuSection),
          }}
        />
      )}
    </div>
  )
}
