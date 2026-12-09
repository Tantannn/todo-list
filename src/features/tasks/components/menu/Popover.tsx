import { useEffect, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { place } from './placement'

type Props = {
  readonly x: number
  readonly y: number
  readonly label: string
  readonly onClose: () => void
  readonly children: ReactNode
}

/** Non-menu floating panel (form fields): backdrop/Escape close it; focus goes in and back. */
export const Popover = ({ x, y, label, onClose, children }: Props) => {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (ref.current) place(ref.current, x, y)
  }, [x, y])

  useEffect(() => {
    const opener = document.activeElement
    ref.current?.querySelector<HTMLElement>('input, select, button')?.focus()
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [])

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    e.preventDefault()
    e.stopPropagation()
    onClose()
  }

  return createPortal(
    <>
      <div aria-hidden className="fixed inset-0 z-40" onPointerDown={onClose} />
      <div
        ref={ref}
        role="dialog"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="fixed z-50 w-72 rounded-lg border border-line bg-surface p-3 shadow-xl"
      >
        {children}
      </div>
    </>,
    document.body,
  )
}
