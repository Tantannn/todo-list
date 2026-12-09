import { Check } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useUid } from '@/features/auth'
import { useLists } from '@/features/lists'
import { reschedulePatch, skipPatch } from '../../taskLogic'
import { deleteTask, duplicateTask, updateTask } from '../../taskRepo'
import { PRIORITIES, type Task, type TaskPatch } from '../../types'
import { PRIORITY_TEXT } from '../constants'

type Props = {
  readonly task: Task
  readonly x: number
  readonly y: number
  readonly onClose: () => void
  readonly onRename: (id: string) => void
}

const VIEWPORT_MARGIN = 8
const DUE_PRESETS = [
  { label: 'Today', days: 0 },
  { label: 'Tomorrow', days: 1 },
  { label: 'Next week', days: 7 },
  { label: 'No date', days: null },
] as const

const ITEM = 'flex h-10 w-full items-center gap-2 rounded-md px-3 text-left text-sm hover:bg-surface-2 focus:bg-surface-2 outline-none'

const Section = ({ label, children }: { readonly label: string; readonly children: ReactNode }) => (
  <div role="group" aria-label={label} className="border-b border-line py-1 last:border-b-0">
    <div className="px-3 pt-1 text-xs text-muted" aria-hidden>
      {label}
    </div>
    {children}
  </div>
)

/** Clamp to the viewport once the menu's size is known (computed position = inline style). */
const place = (el: HTMLDivElement, x: number, y: number) => {
  const { width, height } = el.getBoundingClientRect()
  el.style.left = `${Math.max(VIEWPORT_MARGIN, Math.min(x, window.innerWidth - width - VIEWPORT_MARGIN))}px`
  el.style.top = `${Math.max(VIEWPORT_MARGIN, Math.min(y, window.innerHeight - height - VIEWPORT_MARGIN))}px`
}

const moveFocus = (e: KeyboardEvent<HTMLDivElement>) => {
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]'))
  const i = items.indexOf(document.activeElement as HTMLElement)
  const target = {
    ArrowDown: items[(i + 1) % items.length],
    ArrowUp: items[(i - 1 + items.length) % items.length],
    Home: items[0],
    End: items[items.length - 1],
  }[e.key]
  if (!target) return
  e.preventDefault()
  target.focus()
}

export const TaskContextMenu = ({ task, x, y, onClose, onRename }: Props) => {
  const uid = useUid()
  const lists = useLists().data ?? []
  const menuRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (menuRef.current) place(menuRef.current, x, y)
  }, [x, y])

  // Focus the first item; on close return focus to the opener unless something else
  // (e.g. the inline rename input) already took it.
  useEffect(() => {
    const opener = document.activeElement
    menuRef.current?.querySelector<HTMLElement>('[role^="menuitem"]')?.focus()
    return () => {
      const lost = document.activeElement === document.body || document.activeElement === null
      if (lost && opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [])

  const run = (action: () => void) => () => {
    onClose()
    action()
  }
  const save = (patch: TaskPatch) => run(() => updateTask(uid, task.id, patch))
  const skip = skipPatch(task)

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' || e.key === 'Tab') {
      e.preventDefault()
      e.stopPropagation()
      onClose()
      return
    }
    moveFocus(e)
  }

  return createPortal(
    <>
      <div
        aria-hidden
        className="fixed inset-0 z-40"
        onPointerDown={onClose}
        onContextMenu={(e) => {
          e.preventDefault()
          onClose()
        }}
      />
      <div
        ref={menuRef}
        role="menu"
        aria-label={`Actions for ${task.title}`}
        onKeyDown={onKeyDown}
        className="fixed z-50 max-h-[80vh] w-56 overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-lg"
      >
        <Section label="Due date">
          {DUE_PRESETS.map((p) => (
            <button key={p.label} type="button" role="menuitem" tabIndex={-1} className={ITEM} onClick={save(reschedulePatch(task, p.days))}>
              {p.label}
            </button>
          ))}
          {skip && (
            <button type="button" role="menuitem" tabIndex={-1} className={ITEM} onClick={save(skip)}>
              Skip this occurrence
            </button>
          )}
        </Section>
        <Section label="Priority">
          {PRIORITIES.map((p) => (
            <button
              key={p}
              type="button"
              role="menuitemradio"
              aria-checked={task.priority === p}
              tabIndex={-1}
              className={`${ITEM} capitalize ${PRIORITY_TEXT[p]}`}
              onClick={save({ priority: p })}
            >
              <span className="flex-1">{p}</span>
              {task.priority === p && <Check className="size-4" aria-hidden />}
            </button>
          ))}
        </Section>
        <Section label="Move to list">
          {[{ id: null, name: 'Inbox' }, ...lists].map((l) => (
            <button
              key={l.id ?? 'inbox'}
              type="button"
              role="menuitemradio"
              aria-checked={task.listId === l.id}
              tabIndex={-1}
              className={ITEM}
              onClick={save({ listId: l.id })}
            >
              <span className="min-w-0 flex-1 truncate">{l.name}</span>
              {task.listId === l.id && <Check className="size-4" aria-hidden />}
            </button>
          ))}
        </Section>
        <Section label="Task">
          <button type="button" role="menuitem" tabIndex={-1} className={ITEM} onClick={run(() => onRename(task.id))}>
            Rename
          </button>
          <button type="button" role="menuitem" tabIndex={-1} className={ITEM} onClick={run(() => duplicateTask(uid, task))}>
            Duplicate
          </button>
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            className={`${ITEM} text-danger`}
            onClick={run(() => {
              if (confirm(`Delete "${task.title}"?`)) deleteTask(uid, task.id)
            })}
          >
            Delete
          </button>
        </Section>
      </div>
    </>,
    document.body,
  )
}
