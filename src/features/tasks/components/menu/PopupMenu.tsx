import { ChevronRight } from 'lucide-react'
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { place, VIEWPORT_MARGIN, type Direction } from './placement'

export const MENU_ITEM =
  'flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-sm outline-none hover:bg-surface-2 focus:bg-surface-2 aria-disabled:cursor-default aria-disabled:opacity-50'
export const MENU_ICON = 'size-4 shrink-0 text-muted'

/** Arrow/Home/End over this menu's own items (not a nested submenu's). */
const moveFocus = (e: KeyboardEvent<HTMLDivElement>) => {
  const menu = e.currentTarget
  const items = Array.from(menu.querySelectorAll<HTMLElement>('[role^="menuitem"]')).filter(
    (el) => el.closest('[role="menu"]') === menu,
  )
  const i = items.indexOf(document.activeElement as HTMLElement)
  const target = {
    ArrowDown: items[(i + 1) % items.length],
    ArrowUp: items[(i - 1 + items.length) % items.length],
    Home: items[0],
    End: items[items.length - 1],
  }[e.key]
  if (!target) return false
  e.preventDefault()
  target.focus()
  return true
}

type Props = {
  readonly x: number
  readonly y: number
  readonly direction?: Direction
  readonly label: string
  readonly onClose: () => void
  readonly children: ReactNode
}

/** Portal menu at (x, y): backdrop closes it, focus goes in and comes back to the opener. */
export const PopupMenu = ({ x, y, direction = 'down', label, onClose, children }: Props) => {
  const menuRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (menuRef.current) place(menuRef.current, x, y, direction)
  }, [x, y, direction])

  // On close return focus to the opener unless something else (e.g. an inline input) took it.
  useEffect(() => {
    const opener = document.activeElement
    menuRef.current?.querySelector<HTMLElement>('[role^="menuitem"]')?.focus()
    return () => {
      const lost = document.activeElement === document.body || document.activeElement === null
      if (lost && opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [])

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
        aria-label={label}
        onKeyDown={onKeyDown}
        className="fixed z-50 w-52 rounded-lg border border-line bg-surface p-1 shadow-xl"
      >
        {children}
      </div>
    </>,
    document.body,
  )
}

export const MenuSection = ({ label, children }: { readonly label?: string; readonly children: ReactNode }) => (
  <div role="group" aria-label={label} className="border-b border-line py-1 last:border-b-0">
    {label && (
      <div className="px-2.5 pb-1 text-xs text-muted" aria-hidden>
        {label}
      </div>
    )}
    {children}
  </div>
)

type MenuItemProps = {
  readonly icon: ReactNode
  /** Null = not built yet: shown disabled with a "Soon" hint. */
  readonly onSelect: (() => void) | null
  readonly danger?: boolean
  readonly children: ReactNode
}

export const MenuItem = ({ icon, onSelect, danger = false, children }: MenuItemProps) => (
  <button
    type="button"
    role="menuitem"
    tabIndex={-1}
    // aria-disabled (not disabled) keeps it focusable for arrow-key navigation.
    aria-disabled={onSelect === null}
    onClick={onSelect ?? undefined}
    className={`${MENU_ITEM} ${danger ? 'text-danger' : ''}`}
  >
    {icon}
    <span className="min-w-0 flex-1 truncate">{children}</span>
    {onSelect === null && <span className="text-xs text-muted">Soon</span>}
  </button>
)

type SubmenuProps = {
  readonly icon: ReactNode
  readonly label: string
  readonly children: ReactNode
}

/** Opens on hover, click/tap, Enter or ArrowRight; ArrowLeft/Escape closes back to the trigger. */
export const MenuSubmenu = ({ icon, label, children }: SubmenuProps) => {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const subRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [flip, setFlip] = useState(false)
  const focusFirst = useRef(false)

  useLayoutEffect(() => {
    const sub = subRef.current
    if (!open || !sub) return
    setFlip(sub.getBoundingClientRect().right > window.innerWidth - VIEWPORT_MARGIN)
    if (!focusFirst.current) return
    focusFirst.current = false
    sub.querySelector<HTMLElement>('input, [role^="menuitem"]')?.focus()
  }, [open])

  const openWithFocus = () => {
    focusFirst.current = true
    setOpen(true)
  }

  const close = () => {
    setOpen(false)
    triggerRef.current?.focus()
  }

  return (
    <div
      className="relative"
      onPointerEnter={() => setOpen(true)}
      // Keep it open while focus is inside (e.g. typing in a search box) even if the pointer drifts.
      onPointerLeave={() => !subRef.current?.contains(document.activeElement) && setOpen(false)}
    >
      <button
        ref={triggerRef}
        type="button"
        role="menuitem"
        tabIndex={-1}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={openWithFocus}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowRight') return
          e.preventDefault()
          e.stopPropagation()
          openWithFocus()
        }}
        className={MENU_ITEM}
      >
        {icon}
        <span className="flex-1">{label}</span>
        <ChevronRight className={MENU_ICON} aria-hidden />
      </button>
      {open && (
        <div
          ref={subRef}
          role="menu"
          aria-label={label}
          onKeyDown={(e) => {
            // In a search/new-tag box, Left/Home/End edit the text instead of navigating.
            const typing = e.target instanceof HTMLInputElement && ['ArrowLeft', 'Home', 'End'].includes(e.key)
            if (typing) return e.stopPropagation()
            if (e.key === 'Escape' || e.key === 'ArrowLeft') {
              e.preventDefault()
              e.stopPropagation()
              close()
              return
            }
            if (moveFocus(e)) e.stopPropagation()
          }}
          className={`absolute top-0 z-10 w-52 rounded-lg border border-line bg-surface p-1 shadow-xl ${flip ? 'right-full mr-1' : 'left-full ml-1'}`}
        >
          {children}
        </div>
      )}
    </div>
  )
}
