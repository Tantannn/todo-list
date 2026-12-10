import {
  ArchiveRestore,
  CalendarDays,
  CalendarPlus,
  CalendarX,
  CircleSlash,
  Copy,
  FolderInput,
  Pencil,
  Pin,
  PinOff,
  Repeat,
  StickyNote,
  SquareCheckBig,
  Sun,
  Sunrise,
  Tag,
  Trash2,
} from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import { fromInputs, toTimeInput } from '@/core/dates'
import { useUid } from '@/features/auth'
import { canConvert, convertPatch, reschedulePatch, skipPatch, wontDoPatch } from '../../taskLogic'
import { duplicateTask, moveTaskTree, purgeTasks, restoreTask, trashTaskTree, updateTask } from '../../taskRepo'
import type { Task, TaskPatch } from '../../types'
import { MENU_ICON, MenuItem, MenuSection, MenuSubmenu, PopupMenu } from '../menu/PopupMenu'
import { MoveToItems } from './MoveToItems'
import { PriorityFlags } from './PriorityFlags'
import { TagItems } from './TagItems'
import { useTasks } from '../../useTasks'

type Props = {
  readonly task: Task
  readonly x: number
  readonly y: number
  readonly onClose: () => void
  readonly onRename: (id: string) => void
  /** Opened from the detail panel: close it once the task goes to Trash. */
  readonly onDeleted?: () => void
}

const ICON_BUTTON =
  'flex size-9 items-center justify-center rounded-md text-muted outline-none hover:bg-surface-2 hover:text-fg focus:bg-surface-2 focus:text-fg'

const IconAction = ({ label, onSelect, children }: { readonly label: string; readonly onSelect: () => void; readonly children: ReactNode }) => (
  <button type="button" role="menuitem" tabIndex={-1} aria-label={label} title={label} onClick={onSelect} className={ICON_BUTTON}>
    {children}
  </button>
)

/** Trashed tasks only offer restore / delete forever. */
const TrashMenu = ({ task, x, y, onClose }: Omit<Props, 'onRename' | 'onDeleted'>) => {
  const uid = useUid()
  const run = (action: () => void) => () => {
    onClose()
    action()
  }
  return (
    <PopupMenu x={x} y={y} label={`Actions for ${task.title}`} onClose={onClose}>
      <MenuItem icon={<ArchiveRestore className={MENU_ICON} aria-hidden />} onSelect={run(() => restoreTask(uid, task.id))}>
        Restore
      </MenuItem>
      <MenuItem
        icon={<Trash2 className="size-4 shrink-0" aria-hidden />}
        danger
        onSelect={run(() => {
          if (confirm(`Delete "${task.title}" forever? This can't be undone.`)) purgeTasks(uid, [task.id])
        })}
      >
        Delete forever
      </MenuItem>
    </PopupMenu>
  )
}

export const TaskContextMenu = (props: Props) => {
  const { task, x, y, onClose, onRename, onDeleted } = props
  const uid = useUid()
  const allTasks = useTasks().data ?? []
  const dateInput = useRef<HTMLInputElement>(null)

  if (task.deletedAt !== null) return <TrashMenu {...props} />

  const run = (action: () => void) => () => {
    onClose()
    action()
  }
  const save = (patch: TaskPatch) => run(() => updateTask(uid, task.id, patch))
  const skip = skipPatch(task)
  const isNote = task.kind === 'note'
  const hasLiveChildren = allTasks.some((t) => t.parentId === task.id && t.deletedAt === null)

  return (
    <PopupMenu x={x} y={y} label={`Actions for ${task.title}`} onClose={onClose}>
      {!isNote && (
        <>
          <MenuSection label="Date">
            <div className="flex justify-between px-1">
              <IconAction label="Today" onSelect={save(reschedulePatch(task, 0))}>
                <Sun className="size-5" aria-hidden />
              </IconAction>
              <IconAction label="Tomorrow" onSelect={save(reschedulePatch(task, 1))}>
                <Sunrise className="size-5" aria-hidden />
              </IconAction>
              <IconAction label="Next week" onSelect={save(reschedulePatch(task, 7))}>
                <CalendarPlus className="size-5" aria-hidden />
              </IconAction>
              <IconAction label="Pick a date" onSelect={() => dateInput.current?.showPicker()}>
                <CalendarDays className="size-5" aria-hidden />
              </IconAction>
              {task.dueDate && (
                <IconAction label="Clear date" onSelect={save({ dueDate: null })}>
                  <CalendarX className="size-5" aria-hidden />
                </IconAction>
              )}
            </div>
            <input
              ref={dateInput}
              type="date"
              tabIndex={-1}
              aria-hidden
              className="sr-only"
              onChange={(e) => {
                if (!e.target.value) return
                const time = task.dueDate ? toTimeInput(task.dueDate) : ''
                save({ dueDate: fromInputs(e.target.value, time) })()
              }}
            />
            {skip && (
              <MenuItem icon={<Repeat className={MENU_ICON} aria-hidden />} onSelect={save(skip)}>
                Skip this occurrence
              </MenuItem>
            )}
          </MenuSection>
          <MenuSection label="Priority">
            <PriorityFlags value={task.priority} onSelect={(priority) => save({ priority })()} />
          </MenuSection>
        </>
      )}
      <MenuSection>
        <MenuItem
          icon={task.pinned ? <PinOff className={MENU_ICON} aria-hidden /> : <Pin className={MENU_ICON} aria-hidden />}
          onSelect={save({ pinned: !task.pinned })}
        >
          {task.pinned ? 'Unpin' : 'Pin'}
        </MenuItem>
        {task.status === 'open' && !isNote && (
          <MenuItem icon={<CircleSlash className={MENU_ICON} aria-hidden />} onSelect={save(wontDoPatch(task))}>
            Won't Do
          </MenuItem>
        )}
        <MenuSubmenu icon={<FolderInput className={MENU_ICON} aria-hidden />} label="Move to">
          <MoveToItems task={task} onSelect={(to) => run(() => moveTaskTree(uid, allTasks, task.id, to))()} />
        </MenuSubmenu>
        <MenuSubmenu icon={<Tag className={MENU_ICON} aria-hidden />} label="Tags">
          <TagItems tags={task.tags} onChange={(tags) => updateTask(uid, task.id, { tags })} />
        </MenuSubmenu>
      </MenuSection>
      <MenuSection>
        <MenuItem icon={<Pencil className={MENU_ICON} aria-hidden />} onSelect={run(() => onRename(task.id))}>
          Rename
        </MenuItem>
        <MenuItem icon={<Copy className={MENU_ICON} aria-hidden />} onSelect={run(() => duplicateTask(uid, task))}>
          Duplicate
        </MenuItem>
        {canConvert(task, hasLiveChildren) && (
          <MenuItem
            icon={isNote ? <SquareCheckBig className={MENU_ICON} aria-hidden /> : <StickyNote className={MENU_ICON} aria-hidden />}
            onSelect={save(convertPatch(task))}
          >
            {isNote ? 'Convert to Task' : 'Convert to Note'}
          </MenuItem>
        )}
        <MenuItem
          icon={<Trash2 className="size-4 shrink-0" aria-hidden />}
          danger
          onSelect={run(() => {
            trashTaskTree(uid, allTasks, task.id)
            onDeleted?.()
          })}
        >
          Delete
        </MenuItem>
      </MenuSection>
    </PopupMenu>
  )
}
