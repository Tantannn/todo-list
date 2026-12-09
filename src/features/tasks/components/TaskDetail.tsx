import { ArrowLeft, SkipForward, Trash2 } from 'lucide-react'
import { dueDayKey, fromInputs, toTimeInput } from '@/core/dates'
import { useUid } from '@/features/auth'
import type { TaskList } from '@/features/lists'
import {
  describeRule,
  presetToRule,
  RECURRENCE_PRESETS,
  ruleToPreset,
} from '../recurrence'
import { completionPatch, skipPatch } from '../taskLogic'
import { deleteTask, updateTask } from '../taskRepo'
import { PRIORITIES, type Task, type TaskPatch } from '../types'
import { AiBreakdownButton } from './AiBreakdownButton'
import { PRIORITY_TEXT } from './constants'
import { PriorityCheckbox } from './PriorityCheckbox'
import { SubtaskList } from './SubtaskList'
import { TagEditor } from './TagEditor'

type Props = {
  readonly task: Task
  readonly lists: readonly TaskList[]
  readonly onClose: () => void
}

const FIELD = 'h-11 rounded-lg border border-line bg-bg px-3 outline-none focus:border-accent'

const PRESET_LABELS = { none: 'Never', daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' } as const

// Parent renders with key={task.id}, so uncontrolled inputs reset when switching tasks.
export const TaskDetail = ({ task, lists, onClose }: Props) => {
  const uid = useUid()
  const save = (patch: TaskPatch) => updateTask(uid, task.id, patch)

  const day = task.dueDate ? dueDayKey(task.dueDate) : ''
  const time = task.dueDate ? toTimeInput(task.dueDate) : ''
  const preset = ruleToPreset(task.rrule)
  const skip = skipPatch(task)

  const remove = () => {
    if (!confirm(`Delete "${task.title}"?`)) return
    deleteTask(uid, task.id)
    onClose()
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-1 border-b border-line px-1">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="flex size-11 items-center justify-center text-muted"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </button>
        <PriorityCheckbox
          checked={task.isCompleted}
          priority={task.priority}
          label={`Complete ${task.title}`}
          onToggle={() => save(completionPatch(task))}
        />
        <span className="flex-1" />
        {skip && (
          <button
            type="button"
            onClick={() => save(skip)}
            aria-label="Skip this occurrence"
            title="Skip this occurrence"
            className="flex size-11 items-center justify-center text-muted hover:text-fg"
          >
            <SkipForward className="size-5" aria-hidden />
          </button>
        )}
        <button
          type="button"
          onClick={remove}
          aria-label="Delete task"
          className="flex size-11 items-center justify-center text-muted hover:text-danger"
        >
          <Trash2 className="size-5" aria-hidden />
        </button>
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <input
          defaultValue={task.title}
          aria-label="Title"
          onBlur={(e) => {
            const title = e.target.value.trim()
            if (title && title !== task.title) save({ title })
          }}
          className="w-full bg-transparent text-lg font-semibold outline-none"
        />

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-sm text-muted">Due date</span>
            <input
              type="date"
              value={day}
              onChange={(e) => save({ dueDate: fromInputs(e.target.value, time) })}
              className={`w-full ${FIELD}`}
            />
          </label>
          <label className="space-y-1">
            <span className="text-sm text-muted">Time</span>
            <input
              type="time"
              value={time}
              disabled={!day}
              onChange={(e) => save({ dueDate: fromInputs(day, e.target.value) })}
              className={`w-full ${FIELD} disabled:opacity-50`}
            />
          </label>
        </div>

        <fieldset className="space-y-1">
          <legend className="text-sm text-muted">Priority</legend>
          <div className="flex gap-2">
            {PRIORITIES.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={task.priority === p}
                onClick={() => save({ priority: p })}
                className={`h-11 flex-1 rounded-lg border capitalize ${PRIORITY_TEXT[p]} ${task.priority === p ? 'border-current bg-surface-2' : 'border-line'}`}
              >
                {p}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-sm text-muted">Repeat</span>
            <select
              value={preset}
              onChange={(e) => {
                const value = e.target.value as (typeof RECURRENCE_PRESETS)[number]
                save({ rrule: presetToRule(value) })
              }}
              className={`w-full ${FIELD}`}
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
          <label className="space-y-1">
            <span className="text-sm text-muted">List</span>
            <select
              value={task.listId ?? ''}
              onChange={(e) => save({ listId: e.target.value || null })}
              className={`w-full ${FIELD}`}
            >
              <option value="">Inbox</option>
              {lists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <TagEditor tags={task.tags} onChange={(tags) => save({ tags })} />

        <label className="block space-y-1">
          <span className="text-sm text-muted">Notes</span>
          <textarea
            defaultValue={task.notes}
            rows={5}
            onBlur={(e) => {
              if (e.target.value !== task.notes) save({ notes: e.target.value })
            }}
            className="w-full rounded-lg border border-line bg-bg p-3 outline-none focus:border-accent"
          />
        </label>

        <SubtaskList subtasks={task.subtasks} onChange={(subtasks) => save({ subtasks })} />
        <AiBreakdownButton task={task} />
      </div>
    </div>
  )
}
