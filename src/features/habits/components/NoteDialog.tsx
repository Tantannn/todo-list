import { useEffect, useRef, type FormEvent } from 'react'
import { useUid } from '@/features/auth'
import { fromDayKey } from '../habitLogic'
import { setCheckInNote } from '../habitRepo'
import type { Habit } from '../types'
import { HabitIcon } from './HabitIcon'

type Props = {
  readonly habit: Habit
  readonly dayKey: string
  readonly onClose: () => void
}

/** "Auto pop-up of habit log": asks for a note right after a check-in. */
export const NoteDialog = ({ habit, dayKey, onClose }: Props) => {
  const uid = useUid()
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const text = new FormData(e.currentTarget).get('note')
    if (typeof text === 'string' && text.trim()) setCheckInNote(uid, habit.id, dayKey, text)
    onClose()
  }

  const day = fromDayKey(dayKey).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

  return (
    <dialog
      ref={ref}
      aria-labelledby="note-dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto w-[min(24rem,calc(100%-2rem))] rounded-xl border border-line bg-surface p-0 text-fg shadow-2xl backdrop:bg-black/50"
    >
      <form onSubmit={submit} className="space-y-3 p-5">
        <div className="flex items-center gap-3">
          <HabitIcon habit={habit} size="md" />
          <div>
            <h2 id="note-dialog-title" className="font-semibold">
              {habit.name}
            </h2>
            <p className="text-xs text-muted">Checked in · {day}</p>
          </div>
        </div>
        <textarea
          name="note"
          autoFocus
          defaultValue={habit.notes[dayKey] ?? ''}
          aria-label="Note"
          maxLength={500}
          rows={3}
          placeholder="How did it go?"
          className="w-full resize-none rounded-lg border border-line bg-bg p-2 text-sm outline-none focus:border-accent"
        />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="h-9 rounded-md border border-line px-4 text-sm hover:bg-surface-2">
            Skip
          </button>
          <button type="submit" className="h-9 rounded-md bg-accent px-6 text-sm font-medium text-white">
            Save
          </button>
        </div>
      </form>
    </dialog>
  )
}
