import { useState } from 'react'
import { parseBoundedNumber } from '../../session/sessionLogic'
import {
  displayToMetres,
  distanceUnit,
  formatDuration,
  metresToDisplay,
  parseDuration,
  type SetValues,
  type Track,
} from '../../progress/trackLogic'
import { MAX_REPS } from '../../types'
import type { WeightEntry, WeightUnit } from '../../weight/weightLogic'
import { NUM_INPUT } from './styles'
import { WeightInput } from './WeightInput'

type Props = {
  readonly track: Track
  readonly entry: WeightEntry
  readonly unit: WeightUnit
  readonly values: SetValues
  readonly label: string
  readonly onChange: (patch: Partial<SetValues>) => void
}

/** Text field with a raw draft while focused, so "1:" or "5." aren't reformatted mid-typing. */
const DraftInput = ({
  shown,
  parse,
  onValue,
  label,
  inputMode,
  placeholder = '—',
}: {
  readonly shown: string
  readonly parse: (text: string) => number | null
  readonly onValue: (v: number | null) => void
  readonly label: string
  readonly inputMode: 'decimal' | 'numeric'
  readonly placeholder?: string
}) => {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <input
      type="text"
      inputMode={inputMode}
      value={draft ?? shown}
      onChange={(e) => {
        setDraft(e.target.value)
        onValue(parse(e.target.value))
      }}
      onBlur={() => setDraft(null)}
      aria-label={label}
      placeholder={placeholder}
      className={NUM_INPUT}
    />
  )
}

const RepsInput = ({ values, label, onChange }: Pick<Props, 'values' | 'label' | 'onChange'>) => (
  <input
    type="number"
    inputMode="numeric"
    min={0}
    max={MAX_REPS}
    value={values.reps ?? ''}
    onChange={(e) => onChange({ reps: parseBoundedNumber(e.target.value, MAX_REPS, true) })}
    aria-label={`${label} reps`}
    placeholder="—"
    className={NUM_INPUT}
  />
)

const TimeInput = ({ values, label, onChange }: Pick<Props, 'values' | 'label' | 'onChange'>) => (
  <DraftInput
    shown={values.durationSec === null ? '' : formatDuration(values.durationSec)}
    parse={parseDuration}
    onValue={(durationSec) => onChange({ durationSec })}
    label={`${label} time (m:ss)`}
    inputMode="numeric"
    placeholder="0:00"
  />
)

/** The two value cells of a set row; which fields appear depends on the exercise's track. */
export const SetFields = ({ track, entry, unit, values, label, onChange }: Props) => {
  switch (track) {
    case 'weightReps':
      return (
        <>
          <WeightInput
            totalKg={values.weightKg}
            entry={entry}
            label={`${label} weight`}
            onChange={(weightKg) => onChange({ weightKg })}
          />
          <RepsInput values={values} label={label} onChange={onChange} />
        </>
      )
    case 'reps':
      return (
        <>
          <span className="text-center text-xs text-muted">BW</span>
          <RepsInput values={values} label={label} onChange={onChange} />
        </>
      )
    case 'duration':
      return (
        <>
          <span aria-hidden />
          <TimeInput values={values} label={label} onChange={onChange} />
        </>
      )
    case 'distanceDuration':
      return (
        <>
          <DraftInput
            shown={values.distanceM === null ? '' : String(metresToDisplay(values.distanceM, unit))}
            parse={(t) => {
              const n = Number(t)
              return t.trim() === '' || !Number.isFinite(n) ? null : displayToMetres(Math.max(0, n), unit)
            }}
            onValue={(distanceM) => onChange({ distanceM })}
            label={`${label} distance in ${distanceUnit(unit)}`}
            inputMode="decimal"
          />
          <TimeInput values={values} label={label} onChange={onChange} />
        </>
      )
  }
}
