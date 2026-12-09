import { Pencil, Play, Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useUid } from '@/features/auth'
import { createRoutine } from '../../gymRepo'
import type { SessionSource } from '../../sessionLogic'
import { useRoutines } from '../../useGymData'
import { DayEditor } from './DayEditor'
import { RoutineEditor } from './RoutineEditor'

type Props = {
  readonly routineId: string | undefined
  readonly dayId: string | undefined
  readonly onOpen: (routineId?: string, dayId?: string) => void
  readonly onStart: (source: SessionSource) => void
}

export const RoutinesPanel = ({ routineId, dayId, onOpen, onStart }: Props) => {
  const uid = useUid()
  const routines = useRoutines()
  const [name, setName] = useState('')

  const routine = routines.data?.find((r) => r.id === routineId)
  const day = routine?.days.find((d) => d.id === dayId)
  if (routine && day)
    return <DayEditor key={day.id} routine={routine} day={day} onClose={() => onOpen(routine.id)} />
  if (routine)
    return (
      <RoutineEditor
        key={routine.id}
        routine={routine}
        onOpenDay={(id) => onOpen(routine.id, id)}
        onStart={(d) => onStart({ routine, day: d })}
        onClose={() => onOpen()}
      />
    )

  const create = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onOpen(createRoutine(uid, trimmed))
    setName('')
  }

  return (
    <div className="space-y-3">
      <form onSubmit={create} className="flex items-center gap-2 rounded-xl bg-surface-2 px-3">
        <Plus className="size-5 text-muted" aria-hidden />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New routine, e.g. Push Pull Legs"
          aria-label="New routine name"
          enterKeyHint="done"
          className="h-12 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
        />
      </form>
      {routines.isPending && <p className="text-muted">Loading…</p>}
      {routines.isError && (
        <p role="alert" className="text-danger">
          Couldn't load routines: {routines.error.message}
        </p>
      )}
      {routines.data?.length === 0 && (
        <p className="p-6 text-center text-muted">No routines yet. Create one and add your training days.</p>
      )}
      <ul className="space-y-3">
        {routines.data?.map((r) => (
          <li key={r.id}>
            <section aria-label={r.name} className="space-y-1 rounded-xl bg-surface p-3">
              <header className="flex items-center gap-2">
                <h2 className="flex-1 truncate px-1 font-semibold">{r.name}</h2>
                <button
                  type="button"
                  onClick={() => onOpen(r.id)}
                  aria-label={`Edit routine ${r.name}`}
                  className="flex size-11 items-center justify-center text-muted"
                >
                  <Pencil className="size-4" aria-hidden />
                </button>
              </header>
              {r.days.length === 0 && <p className="px-1 text-sm text-muted">No days yet.</p>}
              <ul className="divide-y divide-line">
                {r.days.map((d) => (
                  <li key={d.id} className="flex items-center gap-2 py-1">
                    <button
                      type="button"
                      onClick={() => onOpen(r.id, d.id)}
                      className="min-h-11 min-w-0 flex-1 rounded-lg px-1 text-left hover:bg-surface-2"
                    >
                      <span className="block font-medium">{d.name}</span>
                      <span className="block truncate text-sm text-muted">
                        {d.exercises.map((e) => e.name).join(', ') || 'No exercises'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onStart({ routine: r, day: d })}
                      aria-label={`Start ${d.name}`}
                      className="flex h-11 items-center gap-1 rounded-lg bg-accent px-3 text-sm font-medium text-white"
                    >
                      <Play className="size-4" aria-hidden /> Start
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </li>
        ))}
      </ul>
    </div>
  )
}
