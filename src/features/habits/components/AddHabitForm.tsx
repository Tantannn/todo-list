import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useUid } from '@/features/auth'
import { createHabit } from '../habitRepo'
import { HABIT_COLORS, type Frequency } from '../types'
import { FrequencyPicker } from './FrequencyPicker'

export const AddHabitForm = () => {
  const uid = useUid()
  const [name, setName] = useState('')
  const [frequency, setFrequency] = useState<Frequency>({ kind: 'daily' })
  const [color, setColor] = useState<string>(HABIT_COLORS[0])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    createHabit(uid, trimmed, frequency, color)
    setName('')
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 rounded-xl bg-surface p-3">
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New habit"
          aria-label="New habit name"
          maxLength={80}
          className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 outline-none focus:border-accent"
        />
        <button
          type="submit"
          aria-label="Add habit"
          className="flex size-11 items-center justify-center rounded-lg bg-accent text-bg"
        >
          <Plus className="size-5" aria-hidden />
        </button>
      </div>
      <FrequencyPicker value={frequency} onChange={setFrequency} />
      <fieldset className="flex gap-1">
        <legend className="sr-only">Color</legend>
        {HABIT_COLORS.map((c, i) => (
          <button
            key={c}
            type="button"
            aria-label={`Color ${i + 1}`}
            aria-pressed={color === c}
            onClick={() => setColor(c)}
            className="flex size-11 items-center justify-center rounded-lg"
          >
            <span
              className={`size-6 rounded-full ${color === c ? 'ring-2 ring-fg ring-offset-2 ring-offset-surface' : ''}`}
              style={{ backgroundColor: c }}
            />
          </button>
        ))}
      </fieldset>
    </form>
  )
}
