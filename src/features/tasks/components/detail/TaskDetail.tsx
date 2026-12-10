import { ChevronLeft } from 'lucide-react'
import { useRef, useState } from 'react'
import { useUid } from '@/features/auth'
import type { TaskList } from '@/features/lists'
import { isLive } from '../../taskLogic'
import { addComment, createChildTasks, moveTaskTree, toggleTask, trashTaskTree, updateTask } from '../../taskRepo'
import { ancestorsOf, indexChildren } from '../../tree/taskTree'
import type { Task, TaskPatch } from '../../types'
import { TaskContextMenu } from '../context-menu/TaskContextMenu'
import { ChildTaskList } from './ChildTaskList'
import { CommentList } from './CommentList'
import { DetailFooter } from './DetailFooter'
import { DetailHeader } from './DetailHeader'
import { NotesEditor } from './notes/NotesEditor'
import { useAiBreakdown } from './useAiBreakdown'
import { useTasks } from '../../useTasks'

type Props = {
  readonly task: Task
  readonly lists: readonly TaskList[]
  /** Opens another task (a subtask or the parent) in this panel. */
  readonly onOpen: (id: string) => void
  readonly onClose: () => void
}

/** Text fields keep the browser's own menu (copy/paste/spellcheck). */
const isEditable = (el: EventTarget) =>
  el instanceof HTMLElement && el.closest('input, textarea, select, [contenteditable="true"]') !== null

const openFirst = (a: Task, b: Task) => Number(a.status !== 'open') - Number(b.status !== 'open')

// Parent renders with key={task.id}, so uncontrolled inputs reset when switching tasks.
export const TaskDetail = ({ task, lists, onOpen, onClose }: Props) => {
  const uid = useUid()
  const allTasks = useTasks().data ?? []
  const commentInput = useRef<HTMLInputElement>(null)
  const titleInput = useRef<HTMLInputElement>(null)
  const [menu, setMenu] = useState<{ readonly x: number; readonly y: number } | null>(null)
  const [formatting, setFormatting] = useState(false)
  const [commenting, setCommenting] = useState(false)

  const childIndex = indexChildren(allTasks.filter(isLive))
  const subtasks = [...(childIndex.get(task.id) ?? [])].sort(openFirst)
  const parent = ancestorsOf(allTasks, task).at(-1)
  const lastChildOrder = Math.max(0, ...subtasks.map((t) => t.sortOrder))
  const ai = useAiBreakdown(task, lastChildOrder)

  const save = (patch: TaskPatch) => updateTask(uid, task.id, patch)
  const remove = () => {
    trashTaskTree(uid, allTasks, task.id)
    onClose()
  }
  const showComments = commenting || task.comments.length > 0

  return (
    <div
      className="flex h-full flex-col"
      onContextMenu={(e) => {
        if (isEditable(e.target)) return
        e.preventDefault()
        setMenu({ x: e.clientX, y: e.clientY })
      }}
    >
      <DetailHeader task={task} onSave={save} onToggle={() => toggleTask(uid, allTasks, task)} onClose={onClose} />

      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {parent && (
          <button
            type="button"
            onClick={() => onOpen(parent.id)}
            className="-ml-1 flex max-w-full items-center gap-0.5 rounded-md px-1 text-xs text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ChevronLeft className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{parent.title}</span>
          </button>
        )}
        <div className="space-y-2 border-b border-line pb-4">
          <input
            ref={titleInput}
            defaultValue={task.title}
            aria-label="Title"
            onBlur={(e) => {
              const title = e.target.value.trim()
              if (title && title !== task.title) save({ title })
            }}
            className="w-full bg-transparent text-xl font-bold outline-none"
          />
          {task.tags.length > 0 && (
            <ul aria-label="Tags" className="flex flex-wrap gap-1.5">
              {task.tags.map((tag) => (
                <li key={tag} className="rounded-full bg-accent/15 px-2 py-0.5 text-xs text-accent">
                  #{tag}
                </li>
              ))}
            </ul>
          )}
          <NotesEditor notes={task.notes} formatting={formatting} onSave={(notes) => save({ notes })} />
        </div>

        {task.kind === 'task' && (
          <ChildTaskList
            parentTitle={task.title}
            subtasks={subtasks}
            hasChildren={(id) => (childIndex.get(id)?.length ?? 0) > 0}
            onToggle={(t) => toggleTask(uid, allTasks, t)}
            onOpen={onOpen}
            onAdd={(title) => createChildTasks(uid, task, [title], lastChildOrder)}
          />
        )}
        {ai.pending && <p className="text-sm text-muted">Breaking down with AI…</p>}
        {ai.error && (
          <p role="alert" className="text-sm text-danger">
            {ai.error}
          </p>
        )}

        {showComments && (
          <CommentList
            comments={task.comments}
            inputRef={commentInput}
            autoFocus={commenting}
            onAdd={(text) => addComment(uid, task.id, text)}
            onRemove={(id) => save({ comments: task.comments.filter((c) => c.id !== id) })}
          />
        )}
      </div>

      <DetailFooter
        task={task}
        lists={lists}
        formatting={formatting}
        aiPending={ai.pending}
        onFormatting={() => setFormatting(!formatting)}
        onComment={() => {
          setCommenting(true)
          commentInput.current?.focus()
        }}
        onSave={save}
        onMove={(to) => moveTaskTree(uid, allTasks, task.id, to)}
        onBreakdown={ai.run}
        onDelete={remove}
      />
      {menu && (
        <TaskContextMenu
          task={task}
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
          onRename={() => titleInput.current?.select()}
          onDeleted={onClose}
        />
      )}
    </div>
  )
}
