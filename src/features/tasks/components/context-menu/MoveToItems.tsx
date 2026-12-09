import { Check, Inbox, List, ListTree, Search } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useLists, type TaskList } from '@/features/lists'
import type { Placement } from '../../taskRepo'
import type { Task } from '../../types'
import { MENU_ICON, MENU_ITEM, MenuSubmenu } from '../menu/PopupMenu'

type Props = { readonly task: Task; readonly onSelect: (to: Placement) => void }

type TargetProps = {
  readonly icon: ReactNode
  readonly checked: boolean
  readonly onSelect: () => void
  readonly children: ReactNode
}

const Target = ({ icon, checked, onSelect, children }: TargetProps) => (
  <button type="button" role="menuitemradio" aria-checked={checked} tabIndex={-1} onClick={onSelect} className={MENU_ITEM}>
    {icon}
    <span className={`min-w-0 flex-1 truncate ${checked ? 'text-accent' : ''}`}>{children}</span>
    {checked && <Check className="size-4 text-accent" aria-hidden />}
  </button>
)

const inList = (task: Task, l: TaskList) => task.listId === l.id && !l.sections.some((s) => s.id === task.sectionId)
const toList = (l: TaskList): Placement => ({ listId: l.id, sectionId: null })

/** TickTick "Move to": search box, Inbox, lists; a list with sections opens a flyout of them. */
export const MoveToItems = ({ task, onSelect }: Props) => {
  const lists = useLists().data ?? []
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()

  const inbox = (
    <Target
      icon={<Inbox className={MENU_ICON} aria-hidden />}
      checked={task.listId === null}
      onSelect={() => onSelect({ listId: null, sectionId: null })}
    >
      Inbox
    </Target>
  )

  // Searching flattens everything into "List" and "List / Section" rows.
  const results = q
    ? lists.flatMap((l) => [
        ...(l.name.toLowerCase().includes(q)
          ? [
              <Target key={l.id} icon={<List className={MENU_ICON} aria-hidden />} checked={inList(task, l)} onSelect={() => onSelect(toList(l))}>
                {l.name}
              </Target>,
            ]
          : []),
        ...l.sections
          .filter((s) => s.name.toLowerCase().includes(q))
          .map((s) => (
            <Target
              key={`${l.id}/${s.id}`}
              icon={<ListTree className={MENU_ICON} aria-hidden />}
              checked={task.sectionId === s.id}
              onSelect={() => onSelect({ listId: l.id, sectionId: s.id })}
            >
              {l.name} / {s.name}
            </Target>
          )),
      ])
    : null

  return (
    <>
      <label className="flex h-9 items-center gap-2 border-b border-line px-2.5 pb-1">
        <Search className={MENU_ICON} aria-hidden />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search"
          aria-label="Search lists"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
        />
      </label>
      <div className="pt-1">
        {results ? (
          results.length > 0 ? results : <p className="px-2.5 py-2 text-sm text-muted">No matches</p>
        ) : (
          <>
            {'inbox'.includes(q) && inbox}
            {lists.map((l) =>
              l.sections.length === 0 ? (
                <Target key={l.id} icon={<List className={MENU_ICON} aria-hidden />} checked={inList(task, l)} onSelect={() => onSelect(toList(l))}>
                  {l.name}
                </Target>
              ) : (
                <MenuSubmenu key={l.id} icon={<List className={MENU_ICON} aria-hidden />} label={l.name}>
                  <Target icon={<List className={MENU_ICON} aria-hidden />} checked={inList(task, l)} onSelect={() => onSelect(toList(l))}>
                    Not Sectioned
                  </Target>
                  {l.sections.map((s) => (
                    <Target
                      key={s.id}
                      icon={<ListTree className={MENU_ICON} aria-hidden />}
                      checked={task.listId === l.id && task.sectionId === s.id}
                      onSelect={() => onSelect({ listId: l.id, sectionId: s.id })}
                    >
                      {s.name}
                    </Target>
                  ))}
                </MenuSubmenu>
              ),
            )}
          </>
        )}
      </div>
    </>
  )
}
