import { useState } from 'react'
import { formatTotal, unitToKg, type WeightUnit } from '../weight/weightLogic'
import { setWeightPrefs, useWeightPrefs } from '../weight/weightPrefs'

const UNITS = ['kg', 'lb'] as const satisfies readonly WeightUnit[]

/** kg/lb switch + bar weight (used by per-side entry). Values convert; nothing stored changes. */
export const WeightSettings = () => {
  const prefs = useWeightPrefs()
  const [draft, setDraft] = useState<string | null>(null)

  const setBar = (text: string) => {
    setDraft(text)
    const n = Number(text)
    if (text.trim() !== '' && Number.isFinite(n) && n >= 0) setWeightPrefs({ barKg: unitToKg(n, prefs.unit) })
  }

  return (
    <div className="flex items-center gap-2 text-sm">
      <label className="flex items-center gap-1 text-muted">
        Bar
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          value={draft ?? formatTotal(prefs.barKg, prefs.unit)}
          onChange={(e) => setBar(e.target.value)}
          onBlur={() => setDraft(null)}
          aria-label={`Bar weight in ${prefs.unit}`}
          className="h-8 w-14 rounded-md bg-surface-2 text-center text-fg tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
      </label>
      <div role="group" aria-label="Weight unit" className="inline-flex rounded-md bg-surface-2 p-0.5">
        {UNITS.map((u) => (
          <button
            key={u}
            type="button"
            aria-pressed={prefs.unit === u}
            onClick={() => setWeightPrefs({ unit: u })}
            className={`h-7 rounded px-2.5 text-xs font-medium ${prefs.unit === u ? 'bg-surface text-accent shadow-sm' : 'text-muted'}`}
          >
            {u}
          </button>
        ))}
      </div>
    </div>
  )
}
