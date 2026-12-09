import { useNavigate } from '@tanstack/react-router'
import { Menu, MoreHorizontal } from 'lucide-react'
import { useState } from 'react'
import { useUid } from '@/features/auth'
import { listsHiddenFromSmart, useLists } from '@/features/lists'
import {
  AddTaskSheet,
  completedInView,
  filterForView,
  purgeTasks,
  QuickAdd,
  sectionActions,
  TaskDetail,
  TaskGroups,
  useTasks,
  useViewPrefs,
  ViewOptionsMenu,
  type GroupLayout,
  type SmartView,
  type ViewMenuActions,
  type ViewKey,
} from '@/features/tasks'
import { useShell } from './shellContext'
import { useListActions } from './sidebar/useListActions'

// Closed views list finished/deleted tasks: flat, no adding.
const CLOSED_VIEWS: readonly SmartView[] = ['completed', 'wontDo', 'trash']

const SMART_TITLES = {
  inbox: 'Inbox',
  today: 'Today',
  week: 'Next 7 Days',
  completed: 'Completed',
  wontDo: "Won't Do",
  trash: 'Trash',
} satisfies Record<SmartView, string>

type Props = { readonly view: ViewKey; readonly selectedId: string | undefined }

export const TaskPage = ({ view, selectedId }: Props) => {
  const uid = useUid()
  const navigate = useNavigate()
  const { toggleSidebar } = useShell()
  const tasksQuery = useTasks()
  const listsQuery = useLists()
  const listActions = useListActions()
  const lists = listsQuery.data ?? []
  const [headerMenu, setHeaderMenu] = useState<{ x: number; y: number } | null>(null)
  const [renamingSection, setRenamingSection] = useState<string | null>(null)
  const { prefs, toggle } = useViewPrefs()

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
  const scope = { hiddenLists: listsHiddenFromSmart(lists) }
  const visible = tasksQuery.data ? filterForView(tasksQuery.data, view, scope) : []
  const isClosedView = view.kind === 'smart' && CLOSED_VIEWS.includes(view.view)
  const completed = tasksQuery.data && prefs.showCompleted ? completedInView(tasksQuery.data, view, scope) : []
  const layout: GroupLayout = (() => {
    if (isClosedView) return { kind: 'flat' }
    if (list) return { kind: 'sections', list }
    return { kind: 'date' }
  })()
  const selected = tasksQuery.data?.find((t) => t.id === selectedId)

  const open = (id: string) => navigate({ to: '.', search: { task: id } })
  const close = () => navigate({ to: '.', search: {}, replace: true })

  const emptyTrash = () => {
    if (confirm(`Delete ${visible.length} task(s) forever? This can't be undone.`))
      purgeTasks(uid, visible.map((t) => t.id))
  }

  const menuActions: ViewMenuActions = isClosedView
    ? { kind: 'closed', onEmptyTrash: view.kind === 'smart' && view.view === 'trash' && visible.length > 0 ? emptyTrash : null }
    : {
        kind: 'open',
        prefs,
        onToggle: toggle,
        list: list
          ? {
              onAddSection: () =>
                setRenamingSection(sectionActions(uid, list, tasksQuery.data ?? []).add(list.sections.length)),
              onDeleteList: () => listActions.remove(list),
            }
          : null,
      }

  const body = (() => {
    if (tasksQuery.isPending) return <p className="p-4 text-muted">Loading…</p>
    if (tasksQuery.isError)
      return (
        <p role="alert" className="p-4 text-danger">
          Couldn't load tasks: {tasksQuery.error.message}
        </p>
      )
    // A list with sections still shows its (empty) section headers.
    if (visible.length === 0 && completed.length === 0 && !(layout.kind === 'sections' && layout.list.sections.length > 0))
      return <p className="p-8 text-center text-sm text-muted">{isClosedView ? 'Nothing here.' : 'No tasks here. Add one above.'}</p>
    return (
      <TaskGroups
        tasks={visible}
        completed={completed}
        showDetails={prefs.showDetails}
        view={view}
        layout={layout}
        selectedId={selectedId}
        onOpen={open}
        renamingSection={renamingSection}
        onRenamingSection={setRenamingSection}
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
          <h1 className="flex-1 truncate text-lg font-bold">{title}</h1>
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={headerMenu !== null}
            aria-label={`${title} options`}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect()
              setHeaderMenu({ x: r.right, y: r.bottom + 4 })
            }}
            className="flex size-11 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg pointer-fine:size-9"
          >
            <MoreHorizontal className="size-5" aria-hidden />
          </button>
          {headerMenu && (
            <ViewOptionsMenu x={headerMenu.x} y={headerMenu.y} onClose={() => setHeaderMenu(null)} actions={menuActions} />
          )}
        </header>
        <div className="pb-safe flex-1 overflow-y-auto px-2 lg:px-4">
          {!isClosedView && (
            <div className="mb-4 hidden lg:block">
              <QuickAdd view={view} />
            </div>
          )}
          {body}
          {/* Room so the floating "+" never covers the last row on phones. */}
          <div className="h-20 lg:hidden" aria-hidden />
        </div>
        {!isClosedView && <AddTaskSheet view={view} />}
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
          className="pt-safe pb-safe outline-none fixed inset-0 z-20 bg-surface print:hidden lg:static lg:z-auto lg:w-96 lg:shrink-0 lg:border-l lg:border-line"
        >
          <TaskDetail key={selected.id} task={selected} lists={lists} onOpen={open} onClose={close} />
        </aside>
      )}
    </>
  )
}
