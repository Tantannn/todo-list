import { Ban, ChartGantt, List, Smile, SquareKanban, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { LIST_COLORS, type ListSettings, type TaskList } from '@/features/lists'

type Props = {
  /** null = "Add List". */
  readonly list: TaskList | null
  readonly onSave: (settings: ListSettings) => void
  readonly onClose: () => void
}

const EMOJIS = [
  '📋', '✅', '📌', '⭐', '🔥', '💡', '🎯', '📚', '💼', '🏠', '🛒', '💰', '🏋️', '🍳', '✈️', '🎮',
  '🎵', '🎨', '🧠', '❤️', '🌱', '🐱', '👋', '📅', '🧹', '🚗', '💻', '📝', '🎁', '🩺', '☕', '🌙',
] as const

const FIELD = 'h-9 w-full rounded-md border border-line bg-bg px-2 text-sm outline-none focus:border-accent'
const SWATCH = 'flex size-6 items-center justify-center rounded-full outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent'

const Row = ({ label, children }: { readonly label: string; readonly children: ReactNode }) => (
  <div className="grid grid-cols-[8rem_1fr] items-center gap-3">
    <span className="text-sm text-muted">{label}</span>
    {children}
  </div>
)

const VIEW_TYPES = [
  { value: 'list', label: 'List', icon: <List className="size-5" aria-hidden />, ready: true },
  { value: 'kanban', label: 'Kanban (soon)', icon: <SquareKanban className="size-5" aria-hidden />, ready: false },
  { value: 'timeline', label: 'Timeline (soon)', icon: <ChartGantt className="size-5" aria-hidden />, ready: false },
] as const

const defaults = (list: TaskList | null, fallbackColor: string): ListSettings => ({
  name: list?.name ?? '',
  emoji: list?.emoji ?? null,
  color: list ? list.color : fallbackColor,
  viewType: list?.viewType ?? 'list',
  kind: list?.kind ?? 'task',
  showInSmart: list?.showInSmart ?? true,
})

/** TickTick "Edit List" / "Add List": native modal dialog (focus trap, Escape, focus return). */
export const EditListDialog = ({ list, onSave, onClose }: Props) => {
  const ref = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState(() => defaults(list, LIST_COLORS[0]))
  // Inline, not a portal popover: a modal dialog makes everything outside it inert.
  const [picking, setPicking] = useState(false)
  const set = (patch: Partial<ListSettings>) => setDraft((d) => ({ ...d, ...patch }))

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const name = draft.name.trim()
    if (!name) return
    onSave({ ...draft, name })
    onClose()
  }

  const custom = draft.color !== null && !LIST_COLORS.includes(draft.color as (typeof LIST_COLORS)[number])

  return (
    <dialog
      ref={ref}
      aria-labelledby="edit-list-title"
      // Escape -> 'cancel'. Not onClose: the effect cleanup's close() (StrictMode re-run) would fire it.
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-xl border border-line bg-surface p-0 text-fg shadow-2xl backdrop:bg-black/50"
    >
      <form onSubmit={submit} className="space-y-4 p-5">
        <div className="flex items-center">
          <h2 id="edit-list-title" className="flex-1 text-center font-semibold">
            {list ? 'Edit List' : 'Add List'}
          </h2>
          <button type="button" aria-label="Close" onClick={onClose} className="flex size-8 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-fg">
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="flex h-10 items-center rounded-md border border-accent bg-bg">
          <button
            type="button"
            aria-label={draft.emoji ? `Icon ${draft.emoji}, change` : 'Choose an icon'}
            aria-expanded={picking}
            aria-controls="list-emoji-grid"
            onClick={() => setPicking(!picking)}
            className="flex h-full w-10 shrink-0 items-center justify-center border-r border-line text-muted hover:text-fg"
          >
            {draft.emoji ?? <Smile className="size-4" aria-hidden />}
          </button>
          <input
            autoFocus
            value={draft.name}
            onChange={(e) => set({ name: e.target.value })}
            placeholder="Name"
            aria-label="List name"
            className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none"
          />
        </div>

        {picking && (
          <div id="list-emoji-grid" className="rounded-md border border-line p-2">
            <div className="grid grid-cols-8 gap-1">
              {EMOJIS.map((e) => (
                <button
                  key={e}
                  type="button"
                  aria-label={e}
                  onClick={() => {
                    set({ emoji: e })
                    setPicking(false)
                  }}
                  className="flex size-8 items-center justify-center rounded-md text-lg hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-accent"
                >
                  {e}
                </button>
              ))}
            </div>
            {draft.emoji && (
              <button
                type="button"
                onClick={() => {
                  set({ emoji: null })
                  setPicking(false)
                }}
                className="mt-2 h-8 w-full rounded-md text-sm text-muted hover:bg-surface-2 hover:text-fg"
              >
                Remove icon
              </button>
            )}
          </div>
        )}

        <Row label="List Color">
          <div role="radiogroup" aria-label="List color" className="flex flex-wrap items-center gap-1.5">
            <button type="button" role="radio" aria-checked={draft.color === null} aria-label="No color" onClick={() => set({ color: null })} className={`${SWATCH} text-muted ${draft.color === null ? 'ring-2 ring-fg' : ''}`}>
              <Ban className="size-5" aria-hidden />
            </button>
            {LIST_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={draft.color === c}
                aria-label={`Color ${c}`}
                onClick={() => set({ color: c })}
                // Data color (user-chosen palette), not a theme token.
                style={{ background: c }}
                className={`${SWATCH} ${draft.color === c ? 'ring-2 ring-fg' : ''}`}
              />
            ))}
            <label
              className={`${SWATCH} relative cursor-pointer bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)] ${custom ? 'ring-2 ring-fg' : ''}`}
              title="Custom color"
            >
              <input
                type="color"
                aria-label="Custom color"
                value={custom && draft.color ? draft.color : '#888888'}
                onChange={(e) => set({ color: e.target.value })}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
          </div>
        </Row>

        <Row label="View Type">
          <div role="radiogroup" aria-label="View type" className="flex gap-2">
            {VIEW_TYPES.map((v) => (
              <button
                key={v.value}
                type="button"
                role="radio"
                aria-checked={draft.viewType === v.value}
                aria-disabled={!v.ready}
                aria-label={v.label}
                title={v.label}
                onClick={() => v.ready && set({ viewType: v.value })}
                className={`flex h-9 w-12 items-center justify-center rounded-md border aria-disabled:cursor-default aria-disabled:opacity-50 ${
                  draft.viewType === v.value ? 'border-accent text-accent' : 'border-line text-muted'
                }`}
              >
                {v.icon}
              </button>
            ))}
          </div>
        </Row>

        <Row label="Folder">
          <select aria-label="Folder" value="" disabled className={`${FIELD} disabled:opacity-60`}>
            <option value="">None</option>
          </select>
        </Row>

        <Row label="List Type">
          <select aria-label="List type" value={draft.kind} onChange={(e) => set({ kind: e.target.value === 'note' ? 'note' : 'task' })} className={FIELD}>
            <option value="task">Task List</option>
            <option value="note" disabled>
              Note List (soon)
            </option>
          </select>
        </Row>

        <Row label="Show in Smart List">
          <select
            aria-label="Show in Smart List"
            value={draft.showInSmart ? 'all' : 'none'}
            onChange={(e) => set({ showInSmart: e.target.value === 'all' })}
            className={FIELD}
          >
            <option value="all">All tasks</option>
            <option value="none">Do not show</option>
          </select>
        </Row>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="h-9 rounded-md border border-line px-4 text-sm hover:bg-surface-2">
            Cancel
          </button>
          <button type="submit" disabled={!draft.name.trim()} className="h-9 rounded-md bg-accent px-5 text-sm text-white disabled:opacity-50">
            Save
          </button>
        </div>
      </form>

    </dialog>
  )
}
