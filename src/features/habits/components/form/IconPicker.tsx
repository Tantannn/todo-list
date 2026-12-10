const ICONS = ['🙂', '💧', '📖', '🏃', '🧘', '💪', '🥗', '😴', '✍️', '🎯', '🦷', '💊'] as const

type Props = {
  readonly value: string | null
  readonly onChange: (icon: string | null) => void
}

const OPTION = 'flex size-11 items-center justify-center rounded-lg text-xl hover:bg-surface-2 aria-pressed:bg-surface-2 aria-pressed:ring-2 aria-pressed:ring-accent'

export const IconPicker = ({ value, onChange }: Props) => (
  <fieldset className="flex flex-wrap gap-1">
    <legend className="sr-only">Icon</legend>
    <button type="button" aria-pressed={value === null} onClick={() => onChange(null)} className={`${OPTION} text-xs text-muted`}>
      None
    </button>
    {ICONS.map((icon) => (
      <button key={icon} type="button" aria-label={`Icon ${icon}`} aria-pressed={value === icon} onClick={() => onChange(icon)} className={OPTION}>
        {icon}
      </button>
    ))}
  </fieldset>
)
