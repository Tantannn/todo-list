import { useState } from 'react'
import { MAX_WEIGHT_KG } from '../../types'
import { displayWeight, storedWeight, type WeightEntry } from '../../weight/weightLogic'
import { useWeightPrefs } from '../../weight/weightPrefs'
import { NUM_INPUT } from './styles'

type Props = {
  readonly totalKg: number | null
  readonly entry: WeightEntry
  readonly label: string
  readonly onChange: (totalKg: number | null) => void
}

/** Shows/accepts per-side or total in kg/lb; always reports the stored total in kg. */
export const WeightInput = ({ totalKg, entry, label, onChange }: Props) => {
  const prefs = useWeightPrefs()
  // While typing, keep the raw text so "20." or "132.5" aren't reformatted mid-keystroke.
  const [draft, setDraft] = useState<string | null>(null)
  const shown = totalKg === null ? '' : String(displayWeight(totalKg, entry, prefs))

  const handle = (text: string) => {
    setDraft(text)
    const n = Number(text)
    if (text.trim() === '' || !Number.isFinite(n)) return onChange(null)
    onChange(Math.min(MAX_WEIGHT_KG, Math.max(0, storedWeight(Math.max(0, n), entry, prefs))))
  }

  return (
    <input
      type="number"
      inputMode="decimal"
      min={0}
      step="any"
      value={draft ?? shown}
      onChange={(e) => handle(e.target.value)}
      onBlur={() => setDraft(null)}
      aria-label={`${label} (${entry === 'perSide' ? `${prefs.unit} per side` : prefs.unit})`}
      placeholder="—"
      className={NUM_INPUT}
    />
  )
}
