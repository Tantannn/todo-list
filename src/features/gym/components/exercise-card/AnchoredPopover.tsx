import { useId, useState, type ReactNode } from 'react'

/** Spread on a button inside the popover to close it on click (native popover target action). */
export type CloseProps = { readonly popoverTarget: string; readonly popoverTargetAction: 'hide' }

type Props = {
  readonly label: string
  readonly trigger: ReactNode
  readonly triggerClassName: string
  readonly children: (closeProps: CloseProps) => ReactNode
}

type Pos = { readonly top: number; readonly right: number }

/** Native popover: top layer, Escape and light dismiss come from the platform. Opens below the trigger, right-aligned. */
export const AnchoredPopover = ({ label, trigger, triggerClassName, children }: Props) => {
  const id = useId()
  const [pos, setPos] = useState<Pos | null>(null)

  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={label}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setPos({ top: r.bottom + 4, right: window.innerWidth - r.right })
        }}
        className={triggerClassName}
      >
        {trigger}
      </button>
      <div
        id={id}
        popover="auto"
        style={pos ? { top: pos.top, right: pos.right } : undefined}
        className="fixed inset-auto m-0 min-w-44 rounded-xl border border-line bg-surface p-1 text-fg shadow-lg"
      >
        {children({ popoverTarget: id, popoverTargetAction: 'hide' })}
      </div>
    </>
  )
}
