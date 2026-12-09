import { CalendarPlus, Sun, Sunrise } from 'lucide-react'
import type { ReactNode } from 'react'
import { dueDayKey, fromInputs, toTimeInput } from '@/core/dates'
import { describeRule, presetToRule, RECURRENCE_PRESETS, ruleToPreset } from '../../recurrence'
import { reschedulePatch } from '../../taskLogic'
import type { Task, TaskPatch } from '../../types'
import { Popover } from '../menu/Popover'

type Props = {
  readonly task: Task
  readonly x: number
  readonly y: number
  readonly onSave: (patch: TaskPatch) => void
  readonly onClose: () => void
}

const FIELD = 'h-9 w-full rounded-md border border-line bg-bg px-2 text-sm outline-none focus:border-accent'
const PRESET_LABELS = { none: 'Never', daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' } as const

const QuickPick = ({ label, onSelect, children }: { readonly label: string; readonly onSelect: () => void; readonly children: ReactNode }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onSelect}
    className="flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
  >
    {children}
  </button>
)

/** Date chip's panel: quick picks, date, time, repeat. Every change saves immediately. */
export const DuePopover = ({ task, x, y, onSave, onClose }: Props) => {
  const day = task.dueDate ? dueDayKey(task.dueDate) : ''
  const time = task.dueDate ? toTimeInput(task.dueDate) : ''
  const preset = ruleToPreset(task.rrule)

  return (
    <Popover x={x} y={y} label="Due date" onClose={onClose}>
      <div className="space-y-3">
        <div className="flex justify-around">
          <QuickPick label="Today" onSelect={() => onSave(reschedulePatch(task, 0))}>
            <Sun className="size-5" aria-hidden />
          </QuickPick>
          <QuickPick label="Tomorrow" onSelect={() => onSave(reschedulePatch(task, 1))}>
            <Sunrise className="size-5" aria-hidden />
          </QuickPick>
          <QuickPick label="Next week" onSelect={() => onSave(reschedulePatch(task, 7))}>
            <CalendarPlus className="size-5" aria-hidden />
          </QuickPick>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-xs text-muted">Date</span>
            <input type="date" value={day} onChange={(e) => onSave({ dueDate: fromInputs(e.target.value, time) })} className={FIELD} />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-muted">Time</span>
            <input
              type="time"
              value={time}
              disabled={!day}
              onChange={(e) => onSave({ dueDate: fromInputs(day, e.target.value) })}
              className={`${FIELD} disabled:opacity-50`}
            />
          </label>
        </div>
        <label className="block space-y-1">
          <span className="text-xs text-muted">Repeat</span>
          <select
            value={preset}
            onChange={(e) => onSave({ rrule: presetToRule(e.target.value as (typeof RECURRENCE_PRESETS)[number]) })}
            className={FIELD}
          >
            {RECURRENCE_PRESETS.map((p) => (
              <option key={p} value={p}>
                {PRESET_LABELS[p]}
              </option>
            ))}
            {preset === 'custom' && task.rrule && (
              <option value="custom" disabled>
                {describeRule(task.rrule)}
              </option>
            )}
          </select>
        </label>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              onSave({ dueDate: null, rrule: null })
              onClose()
            }}
            className="h-8 rounded-md px-3 text-sm text-muted hover:bg-surface-2 hover:text-fg"
          >
            Clear
          </button>
          <button type="button" onClick={onClose} className="h-8 rounded-md bg-accent px-3 text-sm text-white">
            Done
          </button>
        </div>
      </div>
    </Popover>
  )
}
