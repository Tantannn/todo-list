import { Check } from 'lucide-react'
import { useUid } from '@/features/auth'
import { addAmount, setCheckIn } from '../../habitRepo'
import type { DayStatus } from '../../habitLogic'
import type { Habit } from '../../types'

type Props = {
  readonly habit: Habit
  readonly dayKey: string
  readonly status: DayStatus
  /** Called when this press completed the day (for the auto note pop-up). */
  readonly onCompleted: () => void
}

const R = 15
const CIRCUMFERENCE = 2 * Math.PI * R

/**
 * Yes/no habits toggle. Amount habits add 1 per press and show progress; once complete,
 * a press resets the day.
 */
export const CheckButton = ({ habit, dayKey, status, onCompleted }: Props) => {
  const uid = useUid()
  const done = status === 'done'
  const goal = habit.goal
  const amount = habit.amounts[dayKey] ?? 0

  const press = () => {
    if (done) return setCheckIn(uid, habit, dayKey, false)
    if (goal.kind === 'amount') {
      if (addAmount(uid, habit, dayKey, 1)) onCompleted()
      return
    }
    setCheckIn(uid, habit, dayKey, true)
    onCompleted()
  }

  const label =
    goal.kind === 'amount'
      ? `${habit.name}: ${amount} of ${goal.target} ${goal.unit}${done ? ', done. Press to reset' : ', add 1'}`
      : `Done: ${habit.name}${status === 'free' ? ' (not scheduled)' : ''}`

  return (
    <button
      type="button"
      aria-pressed={goal.kind === 'all' ? done : undefined}
      aria-label={label}
      onClick={press}
      disabled={habit.archived}
      className={`relative flex size-11 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${done ? 'bg-accent text-white' : `bg-surface-2 text-muted ${status === 'free' ? 'opacity-50' : ''}`}`}
      style={done && habit.color ? { backgroundColor: habit.color } : undefined}
    >
      {done && <Check className="size-5" aria-hidden />}
      {!done && goal.kind === 'amount' && amount > 0 && (
        <>
          <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden>
            <circle
              cx="18"
              cy="18"
              r={R}
              fill="none"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={`${(amount / goal.target) * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
              className="stroke-accent"
              style={habit.color ? { stroke: habit.color } : undefined}
            />
          </svg>
          <span aria-hidden>{amount}</span>
        </>
      )}
    </button>
  )
}
