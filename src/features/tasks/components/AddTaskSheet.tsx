import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import type { ViewKey } from '../types'
import { QuickAdd } from './QuickAdd'

/**
 * Phone layout (TickTick mobile): a floating "+" instead of the inline input bar.
 * Native <dialog> gives focus trap, Escape and focus return for free.
 */
export const AddTaskSheet = ({ view }: { readonly view: ViewKey }) => {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)

  const show = () => {
    setOpen(true)
    dialogRef.current?.showModal()
  }

  return (
    <>
      <button
        type="button"
        aria-label="Add task"
        onClick={show}
        className="fixed right-5 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-10 flex size-14 items-center justify-center rounded-full bg-accent text-white shadow-lg active:scale-95 lg:hidden"
      >
        <Plus className="size-7" aria-hidden />
      </button>
      <dialog
        ref={dialogRef}
        aria-label="Add task"
        onClose={() => setOpen(false)}
        // Click on the backdrop (the dialog element itself, outside the panel) closes it.
        onClick={(e) => e.target === e.currentTarget && dialogRef.current?.close()}
        className="pb-safe m-0 mt-auto w-full max-w-none rounded-t-2xl bg-surface p-3 text-fg backdrop:bg-black/40 lg:hidden"
      >
        {/* Remount per open so the input is empty and autoFocus fires again. */}
        {open && <QuickAdd view={view} autoFocus />}
      </dialog>
    </>
  )
}
