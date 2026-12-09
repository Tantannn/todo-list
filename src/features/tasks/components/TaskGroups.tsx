import { useUid } from '@/features/auth'
import { completionPatch, groupTasks } from '../taskLogic'
import { updateTask } from '../taskRepo'
import type { Task } from '../types'
import { TaskRow } from './TaskRow'

type Props = {
  readonly tasks: readonly Task[]
  /** Completed view is a flat list; others are grouped by due date. */
  readonly grouped: boolean
  readonly selectedId: string | undefined
  readonly onOpen: (id: string) => void
}

export const TaskGroups = ({ tasks, grouped, selectedId, onOpen }: Props) => {
  const uid = useUid()
  const toggle = (task: Task) => updateTask(uid, task.id, completionPatch(task))
  const groups = grouped ? groupTasks(tasks) : [{ id: 'all', label: '', tasks: [...tasks] }]

  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <section key={g.id} aria-label={g.label || 'Tasks'}>
          {g.label && (
            <h2 className="px-2 pb-1 text-xs font-semibold tracking-wide text-muted uppercase">
              {g.label} <span className="font-normal">{g.tasks.length}</span>
            </h2>
          )}
          <ul>
            {g.tasks.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                selected={t.id === selectedId}
                onToggle={toggle}
                onOpen={onOpen}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
