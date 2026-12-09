import {
  DndContext,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import type { Task } from '../../types'
import { TaskRow, type RowActions } from '../row/TaskRow'

// Mouse: small move threshold keeps clicks. Touch: press-and-hold so scrolling and taps still work.
const POINTER_ACTIVATION = { distance: 5 } as const
const TOUCH_ACTIVATION = { delay: 200, tolerance: 5 } as const

type RowProps = {
  readonly task: Task
  readonly selected: boolean
  readonly editing: boolean
  readonly actions: RowActions
}

const SortableTaskRow = ({ task, ...rest }: RowProps) => {
  const { setNodeRef, setActivatorNodeRef, listeners, transform, transition, isDragging } = useSortable({
    id: task.id,
  })
  return (
    <TaskRow
      task={task}
      {...rest}
      ref={setNodeRef}
      sortable={{
        style: { transform: CSS.Translate.toString(transform), transition },
        dragging: isDragging,
        handle: (
          <span
            ref={setActivatorNodeRef}
            {...listeners}
            aria-hidden
            title="Drag to reorder (Alt+Arrow keys)"
            className="flex h-11 w-5 shrink-0 cursor-grab touch-none items-center justify-center text-muted"
          >
            <GripVertical className="size-4" />
          </span>
        ),
      }}
    />
  )
}

type Props = {
  readonly tasks: readonly Task[]
  readonly selectedId: string | undefined
  readonly editingId: string | null
  readonly actions: RowActions
  /** dnd-kit indices (`to` is post-removal); convert with `slotFromDrop`. */
  readonly onDrop: (id: string, from: number, to: number) => void
}

/** One DndContext per group, so rows can only be reordered within their group. */
export const SortableGroup = ({ tasks, selectedId, editingId, actions, onDrop }: Props) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: POINTER_ACTIVATION }),
    useSensor(TouchSensor, { activationConstraint: TOUCH_ACTIVATION }),
  )
  const ids = tasks.map((t) => t.id)

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const from = ids.indexOf(String(active.id))
    const to = ids.indexOf(String(over.id))
    if (from !== -1 && to !== -1) onDrop(String(active.id), from, to)
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {tasks.map((t) => (
          <SortableTaskRow
            key={t.id}
            task={t}
            selected={t.id === selectedId}
            editing={t.id === editingId}
            actions={actions}
          />
        ))}
      </SortableContext>
    </DndContext>
  )
}
