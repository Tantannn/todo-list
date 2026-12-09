import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import type { ReactNode } from 'react'

// Same activation as task rows: small mouse threshold, press-and-hold on touch.
const POINTER_ACTIVATION = { distance: 5 } as const
const TOUCH_ACTIVATION = { delay: 200, tolerance: 5 } as const

type ContextProps = {
  readonly ids: readonly string[]
  readonly onReorder: (activeId: string, overId: string) => void
  readonly children: ReactNode
}

/** Outer DnD for whole sections; each group's task rows keep their own nested context. */
export const SectionDndContext = ({ ids, onReorder, children }: ContextProps) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: POINTER_ACTIVATION }),
    useSensor(TouchSensor, { activationConstraint: TOUCH_ACTIVATION }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) onReorder(String(active.id), String(over.id))
  }
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={[...ids]} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  )
}

type SectionProps = {
  readonly id: string
  readonly label: string
  /** Renders the group; place `handle` in its header. */
  readonly children: (handle: ReactNode) => ReactNode
}

export const SortableSection = ({ id, label, children }: SectionProps) => {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id,
  })
  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      aria-label={`Reorder section ${label}`}
      title="Drag to reorder"
      className="flex h-9 w-5 shrink-0 cursor-grab touch-none items-center justify-center rounded text-muted opacity-0 group-hover:opacity-100 focus-visible:opacity-100 active:cursor-grabbing pointer-coarse:opacity-100"
    >
      <GripVertical className="size-4" aria-hidden />
    </button>
  )
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={isDragging ? 'relative z-10 rounded-lg bg-bg opacity-90 shadow-lg' : undefined}
    >
      {children(handle)}
    </div>
  )
}
