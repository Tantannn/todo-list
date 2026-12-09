import {
  Activity,
  ChartGantt,
  CircleCheckBig,
  List,
  Plus,
  Printer,
  Settings2,
  Share2,
  SquareKanban,
  TextQuote,
  Trash2,
} from 'lucide-react'
import type { ReactNode } from 'react'
import type { ViewPrefs } from '../views/useViewPrefs'
import { MENU_ICON, MenuItem, MenuSection, PopupMenu } from './menu/PopupMenu'

/** What the page header "⋯" offers: open views get display toggles; lists add section/delete. */
export type ViewMenuActions =
  | {
      readonly kind: 'open'
      readonly prefs: ViewPrefs
      readonly onToggle: (key: keyof ViewPrefs) => void
      readonly list: { readonly onAddSection: () => void; readonly onDeleteList: () => void } | null
    }
  | { readonly kind: 'closed'; readonly onEmptyTrash: (() => void) | null }

type Props = {
  readonly x: number
  readonly y: number
  readonly onClose: () => void
  readonly actions: ViewMenuActions
}

const LAYOUT_BUTTON =
  'flex h-9 flex-1 items-center justify-center rounded-md outline-none hover:bg-surface-2 focus:bg-surface-2 aria-disabled:cursor-default aria-disabled:opacity-50'

/** List is the only layout so far; Kanban/Timeline show as "soon". */
const LayoutRow = () => {
  const layouts: readonly { label: string; icon: ReactNode; ready: boolean }[] = [
    { label: 'List', icon: <List className="size-5" aria-hidden />, ready: true },
    { label: 'Kanban (soon)', icon: <SquareKanban className="size-5" aria-hidden />, ready: false },
    { label: 'Timeline (soon)', icon: <ChartGantt className="size-5" aria-hidden />, ready: false },
  ]
  return (
    <div className="flex gap-1 px-1">
      {layouts.map((l) => (
        <button
          key={l.label}
          type="button"
          role="menuitemradio"
          tabIndex={-1}
          aria-checked={l.ready}
          aria-disabled={!l.ready}
          aria-label={l.label}
          title={l.label}
          className={`${LAYOUT_BUTTON} ${l.ready ? 'text-accent' : 'text-muted'}`}
        >
          {l.icon}
        </button>
      ))}
    </div>
  )
}

export const ViewOptionsMenu = ({ x, y, onClose, actions }: Props) => {
  const run = (action: () => void) => () => {
    onClose()
    action()
  }
  // After the menu's close has rendered, so it isn't in the printout.
  const print = run(() => setTimeout(() => window.print()))

  switch (actions.kind) {
    case 'open': {
      const { prefs, onToggle, list } = actions
      return (
        <PopupMenu x={x} y={y} label="View options" onClose={onClose}>
          <MenuSection label="View">
            <LayoutRow />
          </MenuSection>
          <MenuSection>
            <MenuItem icon={<CircleCheckBig className={MENU_ICON} aria-hidden />} onSelect={run(() => onToggle('showCompleted'))}>
              {prefs.showCompleted ? 'Hide Completed' : 'Show Completed'}
            </MenuItem>
            <MenuItem icon={<TextQuote className={MENU_ICON} aria-hidden />} onSelect={run(() => onToggle('showDetails'))}>
              {prefs.showDetails ? 'Hide Details' : 'Show Details'}
            </MenuItem>
            <MenuItem icon={<Settings2 className={MENU_ICON} aria-hidden />} onSelect={null}>
              View Options
            </MenuItem>
          </MenuSection>
          <MenuSection>
            {list && (
              <MenuItem icon={<Plus className={MENU_ICON} aria-hidden />} onSelect={run(list.onAddSection)}>
                Add Section
              </MenuItem>
            )}
            <MenuItem icon={<Share2 className={MENU_ICON} aria-hidden />} onSelect={null}>
              Share
            </MenuItem>
            <MenuItem icon={<Activity className={MENU_ICON} aria-hidden />} onSelect={null}>
              List Activities
            </MenuItem>
            <MenuItem icon={<Printer className={MENU_ICON} aria-hidden />} onSelect={print}>
              Print
            </MenuItem>
          </MenuSection>
          {list && (
            <MenuSection>
              <MenuItem icon={<Trash2 className="size-4 shrink-0" aria-hidden />} danger onSelect={run(list.onDeleteList)}>
                Delete list
              </MenuItem>
            </MenuSection>
          )}
        </PopupMenu>
      )
    }
    case 'closed':
      return (
        <PopupMenu x={x} y={y} label="View options" onClose={onClose}>
          <MenuItem icon={<Printer className={MENU_ICON} aria-hidden />} onSelect={print}>
            Print
          </MenuItem>
          {actions.onEmptyTrash && (
            <MenuItem icon={<Trash2 className="size-4 shrink-0" aria-hidden />} danger onSelect={run(actions.onEmptyTrash)}>
              Empty trash
            </MenuItem>
          )}
        </PopupMenu>
      )
  }
}
