import { HABIT_COLORS } from '../../types'

type Props = {
  readonly value: string | null
  readonly onChange: (color: string) => void
}

export const ColorPicker = ({ value, onChange }: Props) => (
  <fieldset className="flex gap-1">
    <legend className="sr-only">Color</legend>
    {HABIT_COLORS.map((c, i) => (
      <button
        key={c}
        type="button"
        aria-label={`Color ${i + 1}`}
        aria-pressed={value === c}
        onClick={() => onChange(c)}
        className="flex size-11 items-center justify-center rounded-lg"
      >
        <span
          className={`size-6 rounded-full ${value === c ? 'ring-2 ring-fg ring-offset-2 ring-offset-surface' : ''}`}
          style={{ backgroundColor: c }}
        />
      </button>
    ))}
  </fieldset>
)
