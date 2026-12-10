import { MAX_GOAL_AMOUNT, type Goal } from '../../types'
import { FIELD } from './fieldStyles'

type Props = {
  readonly value: Goal
  readonly onChange: (value: Goal) => void
}

export const GoalField = ({ value, onChange }: Props) => (
  <div className="flex flex-col gap-2">
    <select
      aria-label="Goal"
      value={value.kind}
      onChange={(e) => onChange(e.target.value === 'amount' ? { kind: 'amount', target: 1, unit: 'times' } : { kind: 'all' })}
      className={FIELD}
    >
      <option value="all">Achieve it all</option>
      <option value="amount">Reach a certain amount</option>
    </select>
    {value.kind === 'amount' && (
      <div className="flex items-center gap-2 text-sm text-muted">
        Daily
        <input
          type="number"
          aria-label="Daily amount"
          min={1}
          max={MAX_GOAL_AMOUNT}
          value={value.target}
          onChange={(e) => onChange({ ...value, target: Math.trunc(Number(e.target.value)) || 0 })}
          className={`${FIELD} w-24`}
        />
        <input
          aria-label="Unit"
          maxLength={20}
          value={value.unit}
          onChange={(e) => onChange({ ...value, unit: e.target.value })}
          placeholder="times"
          className={`${FIELD} min-w-0 flex-1`}
        />
      </div>
    )}
  </div>
)
