import { ArrowDown, ArrowUp, MoreHorizontal, Replace, Trash2 } from 'lucide-react'
import { AnchoredPopover } from './AnchoredPopover'

export type ExerciseMenuActions = {
  readonly isFirst: boolean
  readonly isLast: boolean
  readonly onReplace: () => void
  readonly onMove: (delta: -1 | 1) => void
  readonly onRemove: () => void
}

type Props = { readonly name: string; readonly actions: ExerciseMenuActions }

const ITEM = 'flex h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm hover:bg-surface-2 disabled:opacity-40'

export const ExerciseMenu = ({ name, actions }: Props) => (
  <AnchoredPopover
    label={`${name} options`}
    trigger={<MoreHorizontal className="size-5" aria-hidden />}
    triggerClassName="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-surface-2"
  >
    {(close) => (
      <div className="flex flex-col">
        <button type="button" {...close} onClick={actions.onReplace} className={ITEM}>
          <Replace className="size-4" aria-hidden /> Replace exercise
        </button>
        <button type="button" {...close} disabled={actions.isFirst} onClick={() => actions.onMove(-1)} className={ITEM}>
          <ArrowUp className="size-4" aria-hidden /> Move up
        </button>
        <button type="button" {...close} disabled={actions.isLast} onClick={() => actions.onMove(1)} className={ITEM}>
          <ArrowDown className="size-4" aria-hidden /> Move down
        </button>
        <button
          type="button"
          {...close}
          onClick={() => {
            if (confirm(`Remove ${name}?`)) actions.onRemove()
          }}
          className={`${ITEM} text-danger`}
        >
          <Trash2 className="size-4" aria-hidden /> Remove
        </button>
      </div>
    )}
  </AnchoredPopover>
)
