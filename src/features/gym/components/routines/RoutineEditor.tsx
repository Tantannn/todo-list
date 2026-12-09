import { ArrowDown, ArrowLeft, ArrowUp, ChevronRight, Play, Plus, Trash2 } from 'lucide-react'
import { useUid } from '@/features/auth'
import { deleteRoutine, updateRoutine } from '../../gymRepo'
import { moveItem, newDay, nextDayName, patchDay } from '../../routineLogic'
import type { Routine, RoutineDay } from '../../types'

type Props = {
  readonly routine: Routine
  readonly onOpenDay: (dayId: string) => void
  readonly onStart: (day: RoutineDay) => void
  readonly onClose: () => void
}

const ICON_BTN = 'flex size-11 items-center justify-center text-muted disabled:opacity-30'

// Parent renders with key={routine.id} so uncontrolled inputs reset per routine.
export const RoutineEditor = ({ routine, onOpenDay, onStart, onClose }: Props) => {
  const uid = useUid()
  const saveDays = (days: RoutineDay[]) => updateRoutine(uid, routine.id, { days })

  const addDay = () => {
    const day = newDay(nextDayName(routine.days))
    saveDays([...routine.days, day])
    onOpenDay(day.id)
  }

  const removeDay = (day: RoutineDay) => {
    if (confirm(`Delete day "${day.name}"?`)) saveDays(routine.days.filter((d) => d.id !== day.id))
  }

  const remove = () => {
    if (!confirm(`Delete routine "${routine.name}"?`)) return
    deleteRoutine(uid, routine.id)
    onClose()
  }

  return (
    <div className="space-y-3">
      <header className="flex items-center gap-1">
        <button type="button" onClick={onClose} aria-label="Back to routines" className={ICON_BTN}>
          <ArrowLeft className="size-5" aria-hidden />
        </button>
        <input
          defaultValue={routine.name}
          aria-label="Routine name"
          onBlur={(e) => {
            const name = e.target.value.trim()
            if (name && name !== routine.name) updateRoutine(uid, routine.id, { name })
          }}
          className="min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none"
        />
        <button type="button" onClick={remove} aria-label="Delete routine" className={`${ICON_BTN} hover:text-danger`}>
          <Trash2 className="size-5" aria-hidden />
        </button>
      </header>

      <ol className="space-y-2">
        {routine.days.map((d, i) => (
          <li key={d.id} className="flex items-center gap-1 rounded-xl bg-surface p-2">
            <input
              defaultValue={d.name}
              aria-label={`Day ${i + 1} name`}
              onBlur={(e) => {
                const name = e.target.value.trim()
                if (name && name !== d.name) saveDays(patchDay(routine.days, d.id, { name }))
              }}
              className="h-11 min-w-0 flex-1 rounded-lg bg-transparent px-2 font-medium outline-none focus:bg-surface-2"
            />
            <button
              type="button"
              disabled={i === 0}
              onClick={() => saveDays(moveItem(routine.days, i, -1))}
              aria-label={`Move ${d.name} up`}
              className={ICON_BTN}
            >
              <ArrowUp className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              disabled={i === routine.days.length - 1}
              onClick={() => saveDays(moveItem(routine.days, i, 1))}
              aria-label={`Move ${d.name} down`}
              className={ICON_BTN}
            >
              <ArrowDown className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => removeDay(d)}
              aria-label={`Delete ${d.name}`}
              className={`${ICON_BTN} hover:text-danger`}
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
            <button type="button" onClick={() => onStart(d)} aria-label={`Start ${d.name}`} className={ICON_BTN}>
              <Play className="size-4 text-accent" aria-hidden />
            </button>
            <button type="button" onClick={() => onOpenDay(d.id)} aria-label={`Edit ${d.name}`} className={ICON_BTN}>
              <ChevronRight className="size-5" aria-hidden />
            </button>
          </li>
        ))}
      </ol>

      <button
        type="button"
        onClick={addDay}
        className="flex h-12 w-full items-center justify-center gap-1 rounded-xl bg-surface-2 text-accent"
      >
        <Plus className="size-4" aria-hidden /> Add day
      </button>
    </div>
  )
}
