import { CircleSlash, Inbox, MessageSquareText, MoreHorizontal, Repeat, Sparkles, Tag, Trash2, Type } from 'lucide-react'
import { useState } from 'react'
import type { TaskList } from '@/features/lists'
import { skipPatch, wontDoPatch } from '../../taskLogic'
import type { Placement } from '../../taskRepo'
import type { Task, TaskPatch } from '../../types'
import { MoveToItems } from '../context-menu/MoveToItems'
import { TagItems } from '../context-menu/TagItems'
import { MENU_ICON, MenuItem, MenuSection, MenuSubmenu, PopupMenu } from '../menu/PopupMenu'

type Props = {
  readonly task: Task
  readonly lists: readonly TaskList[]
  readonly formatting: boolean
  readonly aiPending: boolean
  readonly onFormatting: () => void
  readonly onComment: () => void
  readonly onSave: (patch: TaskPatch) => void
  readonly onMove: (to: Placement) => void
  readonly onBreakdown: () => void
  readonly onDelete: () => void
}

type Open = { readonly kind: 'list' | 'more'; readonly x: number; readonly y: number } | null

const ICON_BUTTON =
  'flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent aria-pressed:text-accent'

/** TickTick bottom bar: [list picker] ......... [A] [comment] [⋯]. */
export const DetailFooter = (props: Props) => {
  const { task, lists, formatting, aiPending, onFormatting, onComment, onSave, onMove, onBreakdown, onDelete } = props
  const [open, setOpen] = useState<Open>(null)
  const list = lists.find((l) => l.id === task.listId)
  const skip = skipPatch(task)

  const close = () => setOpen(null)
  const run = (action: () => void) => () => {
    close()
    action()
  }

  return (
    <footer className="flex h-12 items-center gap-1 border-t border-line px-2">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open?.kind === 'list'}
        aria-label={`List: ${list?.name ?? 'Inbox'}. Move to…`}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setOpen({ kind: 'list', x: r.left, y: r.top - 4 })
        }}
        className="flex h-9 min-w-0 items-center gap-2 rounded-md px-2 text-sm hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-accent"
      >
        {list ? (
          (list.emoji ?? (
            // Data color (user-chosen), not a theme token: computed inline style.
            <span className="size-2.5 shrink-0 rounded-full bg-muted" style={list.color ? { background: list.color } : undefined} aria-hidden />
          ))
        ) : (
          <Inbox className="size-4 shrink-0 text-muted" aria-hidden />
        )}
        <span className="truncate">{list?.name ?? 'Inbox'}</span>
      </button>
      <span className="flex-1" />
      <button type="button" aria-label="Formatting toolbar" title="Formatting" aria-pressed={formatting} onClick={onFormatting} className={ICON_BUTTON}>
        <Type className="size-4" aria-hidden />
      </button>
      <button type="button" aria-label="Add comment" title="Comment" onClick={onComment} className={ICON_BUTTON}>
        <MessageSquareText className="size-4" aria-hidden />
      </button>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open?.kind === 'more'}
        aria-label="More actions"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setOpen({ kind: 'more', x: r.right, y: r.top - 4 })
        }}
        className={ICON_BUTTON}
      >
        <MoreHorizontal className="size-4" aria-hidden />
      </button>

      {open?.kind === 'list' && (
        <PopupMenu x={open.x} y={open.y} direction="up" label="Move to" onClose={close}>
          <MoveToItems task={task} onSelect={(to) => run(() => onMove(to))()} />
        </PopupMenu>
      )}
      {open?.kind === 'more' && (
        <PopupMenu x={open.x} y={open.y} direction="up" label={`More actions for ${task.title}`} onClose={close}>
          <MenuSection>
            <MenuSubmenu icon={<Tag className={MENU_ICON} aria-hidden />} label="Tags">
              <TagItems tags={task.tags} onChange={(tags) => onSave({ tags })} />
            </MenuSubmenu>
            {skip && (
              <MenuItem icon={<Repeat className={MENU_ICON} aria-hidden />} onSelect={run(() => onSave(skip))}>
                Skip this occurrence
              </MenuItem>
            )}
            {task.status === 'open' && (
              <MenuItem icon={<CircleSlash className={MENU_ICON} aria-hidden />} onSelect={run(() => onSave(wontDoPatch(task)))}>
                Won't Do
              </MenuItem>
            )}
            <MenuItem icon={<Sparkles className={MENU_ICON} aria-hidden />} onSelect={run(onBreakdown)}>
              {aiPending ? 'Breaking down…' : 'Break down with AI'}
            </MenuItem>
          </MenuSection>
          <MenuSection>
            <MenuItem icon={<Trash2 className="size-4 shrink-0" aria-hidden />} danger onSelect={run(onDelete)}>
              Delete
            </MenuItem>
          </MenuSection>
        </PopupMenu>
      )}
    </footer>
  )
}
