import { Minus, Plus, Timer } from 'lucide-react'
import { formatDuration } from '../../session/sessionLogic'
import { MAX_REST_SEC, REST_STEP_SEC } from '../../types'
import { AnchoredPopover } from './AnchoredPopover'

const PRESETS = [30, 60, 90, 120, 180, 300] as const
const STEP = 'flex size-9 items-center justify-center rounded-lg bg-surface-2 disabled:opacity-40'

type Props = {
  readonly name: string
  readonly restSec: number
  readonly onChange: (sec: number) => void
}

const clamp = (sec: number) => Math.min(MAX_REST_SEC, Math.max(0, sec))

export const RestChip = ({ name, restSec, onChange }: Props) => (
  <AnchoredPopover
    label={`${name} rest ${restSec === 0 ? 'off' : formatDuration(restSec)}, change`}
    trigger={
      <>
        <Timer className="size-3.5" aria-hidden />
        {restSec === 0 ? 'Off' : formatDuration(restSec)}
      </>
    }
    triggerClassName="flex h-7 items-center gap-1 rounded-full bg-surface-2 px-2.5 text-xs font-medium text-muted tabular-nums hover:text-fg"
  >
    {() => (
      <div className="w-56 space-y-2 p-2">
        <p className="text-xs font-semibold text-muted uppercase">Rest timer</p>
        <div className="flex items-center justify-between">
          <button
            type="button"
            disabled={restSec <= 0}
            onClick={() => onChange(clamp(restSec - REST_STEP_SEC))}
            aria-label={`${REST_STEP_SEC} seconds less`}
            className={STEP}
          >
            <Minus className="size-4" aria-hidden />
          </button>
          <span className="font-mono text-lg tabular-nums" aria-live="polite">
            {formatDuration(restSec)}
          </span>
          <button
            type="button"
            disabled={restSec >= MAX_REST_SEC}
            onClick={() => onChange(clamp(restSec + REST_STEP_SEC))}
            aria-label={`${REST_STEP_SEC} seconds more`}
            className={STEP}
          >
            <Plus className="size-4" aria-hidden />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={p === restSec}
              onClick={() => onChange(p)}
              className={`h-8 rounded-lg text-sm tabular-nums ${p === restSec ? 'bg-accent text-white' : 'bg-surface-2'}`}
            >
              {formatDuration(p)}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onChange(0)}
          className="h-8 w-full rounded-lg text-sm text-muted hover:bg-surface-2"
        >
          No rest timer
        </button>
      </div>
    )}
  </AnchoredPopover>
)
