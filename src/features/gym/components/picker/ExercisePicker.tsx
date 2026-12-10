import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { EQUIPMENT, EXERCISE_LIBRARY, MUSCLES, type Equipment, type Muscle } from '../../exercises/exerciseLibrary'
import { EQUIPMENT_LABEL, MUSCLE_LABEL, filterExercises } from '../../exercises/exerciseLogic'
import type { ExercisePick } from '../../routines/routineLogic'
import { useCustomExercises } from '../../data/useGymData'
import { CustomExerciseForm } from './CustomExerciseForm'

type Props = { readonly onClose: () => void } & (
  | { readonly mode: 'add'; readonly onAdd: (picks: ExercisePick[]) => void }
  | { readonly mode: 'replace'; readonly replacing: string; readonly onReplace: (pick: ExercisePick) => void }
)

const SELECT = 'h-11 min-w-0 flex-1 rounded-lg bg-surface-2 px-2 text-fg outline-none focus:ring-2 focus:ring-accent'

/** Mount to open. Native modal dialog: focus trap, Escape and focus return come from the platform. */
export const ExercisePicker = (props: Props) => {
  const { onClose } = props
  const custom = useCustomExercises()
  const [queryText, setQueryText] = useState('')
  const [muscle, setMuscle] = useState<Muscle | null>(null)
  const [equipment, setEquipment] = useState<Equipment | null>(null)
  const [picked, setPicked] = useState<readonly ExercisePick[]>([])

  const all = [...EXERCISE_LIBRARY, ...(custom.data ?? [])]
  const results = filterExercises(all, { query: queryText, muscle, equipment })
  const isPicked = (id: string) => picked.some((p) => p.exerciseId === id)
  const title = props.mode === 'add' ? 'Add exercises' : `Replace ${props.replacing}`
  const toggle = (pick: ExercisePick) =>
    setPicked((prev) =>
      prev.some((p) => p.exerciseId === pick.exerciseId)
        ? prev.filter((p) => p.exerciseId !== pick.exerciseId)
        : [...prev, pick],
    )

  const choose = (pick: ExercisePick) => (props.mode === 'replace' ? props.onReplace(pick) : toggle(pick))

  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) el.showModal()
      }}
      onClose={onClose}
      aria-label={title}
      className="m-auto flex h-[90dvh] w-[min(36rem,100vw-1rem)] flex-col rounded-xl bg-bg p-0 text-fg backdrop:bg-black/50"
    >
      <header className="flex items-center gap-2 border-b border-line p-2">
        <h2 className="flex-1 truncate px-2 font-semibold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex size-11 items-center justify-center text-muted"
        >
          <X className="size-5" aria-hidden />
        </button>
      </header>
      <div className="space-y-2 p-2">
        <input
          type="search"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Search exercises"
          aria-label="Search exercises"
          className="h-11 w-full rounded-lg bg-surface-2 px-3 outline-none focus:ring-2 focus:ring-accent"
        />
        <div className="flex gap-2">
          <select
            aria-label="Filter by muscle"
            value={muscle ?? ''}
            onChange={(e) => setMuscle(MUSCLES.find((m) => m === e.target.value) ?? null)}
            className={SELECT}
          >
            <option value="">All muscles</option>
            {MUSCLES.map((m) => (
              <option key={m} value={m}>
                {MUSCLE_LABEL[m]}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by equipment"
            value={equipment ?? ''}
            onChange={(e) => setEquipment(EQUIPMENT.find((q) => q === e.target.value) ?? null)}
            className={SELECT}
          >
            <option value="">All equipment</option>
            {EQUIPMENT.map((q) => (
              <option key={q} value={q}>
                {EQUIPMENT_LABEL[q]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <ul className="flex-1 overflow-y-auto px-2" aria-label="Exercises">
        {results.length === 0 && <li className="p-4 text-center text-muted">No matching exercises.</li>}
        {results.map((e) => {
          const on = isPicked(e.id)
          return (
            <li key={e.id}>
              <button
                type="button"
                role={props.mode === 'add' ? 'checkbox' : undefined}
                aria-checked={props.mode === 'add' ? on : undefined}
                onClick={() => choose({ exerciseId: e.id, name: e.name })}
                className="flex min-h-12 w-full items-center gap-3 rounded-lg px-2 text-left hover:bg-surface-2"
              >
                <span className="flex-1">
                  <span className="block">{e.name}</span>
                  <span className="block text-xs text-muted">
                    {MUSCLE_LABEL[e.muscle]} · {EQUIPMENT_LABEL[e.equipment]}
                  </span>
                </span>
                <span
                  hidden={props.mode === 'replace'}
                  className={`flex size-6 items-center justify-center rounded border-2 ${on ? 'border-accent bg-accent text-white' : 'border-line text-transparent'}`}
                >
                  <Check className="size-4" strokeWidth={3} aria-hidden />
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <footer className="space-y-2 border-t border-line p-2">
        <CustomExerciseForm
          initialName={queryText}
          onCreated={(e) => choose({ exerciseId: e.id, name: e.name })}
        />
        {props.mode === 'add' && (
          <button
            type="button"
            disabled={picked.length === 0}
            onClick={() => props.onAdd([...picked])}
            className="h-12 w-full rounded-lg bg-accent font-medium text-white disabled:opacity-50"
          >
            Add {picked.length > 0 ? `${picked.length} ` : ''}exercise{picked.length === 1 ? '' : 's'}
          </button>
        )}
      </footer>
    </dialog>
  )
}
