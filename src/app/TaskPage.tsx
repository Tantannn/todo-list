import { useNavigate } from '@tanstack/react-router'
import { Menu, Trash2 } from 'lucide-react'
import { useUid } from '@/features/auth'
import { deleteList, useLists } from '@/features/lists'
import {
  filterForView,
  moveTasksToInbox,
  QuickAdd,
  TaskDetail,
  TaskGroups,
  useTasks,
  type SmartView,
  type ViewKey,
} from '@/features/tasks'
import { useShell } from './shellContext'

const SMART_TITLES = {
  inbox: 'Inbox',
  today: 'Today',
  week: 'Next 7 Days',
  completed: 'Completed',
} satisfies Record<SmartView, string>

type Props = { readonly view: ViewKey; readonly selectedId: string | undefined }

export const TaskPage = ({ view, selectedId }: Props) => {
  const uid = useUid()
  const navigate = useNavigate()
  const { toggleSidebar } = useShell()
  const tasksQuery = useTasks()
  const listsQuery = useLists()
  const lists = listsQuery.data ?? []

  const list = view.kind === 'list' ? lists.find((l) => l.id === view.listId) : undefined
  const title = (() => {
    switch (view.kind) {
      case 'smart':
        return SMART_TITLES[view.view]
      case 'list':
        return list?.name ?? ''
      case 'tag':
        return `#${view.tag}`
    }
  })()
  const visible = tasksQuery.data ? filterForView(tasksQuery.data, view) : []
  const selected = tasksQuery.data?.find((t) => t.id === selectedId)

  const open = (id: string) => navigate({ to: '.', search: { task: id } })
  const close = () => navigate({ to: '.', search: {}, replace: true })

  const removeList = () => {
    if (!list || !confirm(`Delete list "${list.name}"? Its tasks move to Inbox.`)) return
    moveTasksToInbox(uid, tasksQuery.data ?? [], list.id)
    deleteList(uid, list.id)
    navigate({ to: '/view/$view', params: { view: 'inbox' } })
  }

  const body = (() => {
    if (tasksQuery.isPending) return <p className="p-4 text-muted">Loading…</p>
    if (tasksQuery.isError)
      return (
        <p role="alert" className="p-4 text-danger">
          Couldn't load tasks: {tasksQuery.error.message}
        </p>
      )
    if (visible.length === 0)
      return <p className="p-8 text-center text-muted">No tasks here. Add one above.</p>
    return (
      <TaskGroups
        tasks={visible}
        grouped={!(view.kind === 'smart' && view.view === 'completed')}
        selectedId={selectedId}
        onOpen={open}
      />
    )
  })()

  return (
    <>
      <section className="pt-safe flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-1 px-2 py-2">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Toggle sidebar"
            className="flex size-11 items-center justify-center rounded-lg hover:bg-surface-2"
          >
            <Menu className="size-5" aria-hidden />
          </button>
          <h1 className="flex-1 truncate text-xl font-semibold">{title}</h1>
          {list && (
            <button
              type="button"
              onClick={removeList}
              aria-label="Delete list"
              className="flex size-11 items-center justify-center text-muted hover:text-danger"
            >
              <Trash2 className="size-5" aria-hidden />
            </button>
          )}
        </header>
        <div className="pb-safe flex-1 overflow-y-auto px-2 lg:px-4">
          {!(view.kind === 'smart' && view.view === 'completed') && (
            <div className="mb-4">
              <QuickAdd view={view} />
            </div>
          )}
          {body}
        </div>
      </section>

      {selected && (
        // key remounts per task so autoFocus moves focus in again; Escape works while focus is inside.
        <aside
          key={selected.id}
          role="dialog"
          aria-label="Task details"
          tabIndex={-1}
          autoFocus
          onKeyDown={(e) => e.key === 'Escape' && close()}
          className="pt-safe pb-safe outline-none fixed inset-0 z-20 bg-surface lg:static lg:z-auto lg:w-96 lg:shrink-0 lg:border-l lg:border-line"
        >
          <TaskDetail key={selected.id} task={selected} lists={lists} onClose={close} />
        </aside>
      )}
    </>
  )
}
