import { useMatchRoute, useNavigate } from '@tanstack/react-router'
import { useUid } from '@/features/auth'
import { createList, deleteList, updateList, type ListSettings, type TaskList } from '@/features/lists'
import { copyListTasks, moveTasksToInbox, useTasks } from '@/features/tasks'

/** List commands shared by the sidebar menu and the list page's header menu. */
export const useListActions = () => {
  const uid = useUid()
  const navigate = useNavigate()
  const matchRoute = useMatchRoute()
  const tasks = useTasks().data ?? []

  const leaveIfOpen = (list: TaskList) => {
    if (matchRoute({ to: '/list/$listId', params: { listId: list.id } }))
      navigate({ to: '/view/$view', params: { view: 'inbox' } })
  }

  return {
    create: (settings: ListSettings) => {
      const id = createList(uid, settings)
      navigate({ to: '/list/$listId', params: { listId: id } })
    },
    save: (list: TaskList, settings: ListSettings) => updateList(uid, list.id, settings),
    setPinned: (list: TaskList, pinned: boolean) => updateList(uid, list.id, { pinned }),
    setArchived: (list: TaskList, archived: boolean) => {
      updateList(uid, list.id, { archived, pinned: false })
      if (archived) leaveIfOpen(list)
    },
    /** Copies settings, sections (new ids) and open tasks with their subtask trees. */
    duplicate: (list: TaskList) => {
      const sectionMap = new Map(list.sections.map((s) => [s.id, crypto.randomUUID()]))
      const id = createList(uid, {
        name: `${list.name} copy`,
        emoji: list.emoji,
        color: list.color,
        viewType: list.viewType,
        kind: list.kind,
        showInSmart: list.showInSmart,
        sections: list.sections.map((s) => ({ ...s, id: sectionMap.get(s.id) as string })),
      })
      copyListTasks(uid, tasks, list.id, id, sectionMap)
    },
    remove: (list: TaskList) => {
      if (!confirm(`Delete list "${list.name}"? Its tasks move to Inbox.`)) return
      moveTasksToInbox(uid, tasks, list.id)
      deleteList(uid, list.id)
      leaveIfOpen(list)
    },
  }
}
