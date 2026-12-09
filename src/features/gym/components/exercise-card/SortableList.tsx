import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'

/** The rendered drag handle button; the item places it where it wants. */
export type DragHandle = ReactNode

type Item = { readonly id: string; readonly name: string }

type Props<T extends Item> = {
  readonly items: readonly T[]
  readonly label: string
  /** Called once, on drop. */
  readonly onReorder: (activeId: string, overId: string) => void
  readonly renderItem: (item: T, index: number, handle: DragHandle) => ReactNode
  /** Gap between items; cards default to roomy spacing. */
  readonly className?: string
  /**
   * cards: fade-in on mount + animated size changes.
   * none: for collapsible content, where size animation scales children and nested entry animations bounce.
   */
  readonly animation?: Animation
}

type Animation = 'cards' | 'none'

export const SortableList = <T extends Item,>({
  items,
  label,
  onReorder,
  renderItem,
  className = 'space-y-3',
  animation = 'cards',
}: Props<T>) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (over && active.id !== over.id) onReorder(String(active.id), String(over.id))
      }}
    >
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <ol aria-label={label} className={className}>
          {items.map((item, i) => (
            <SortableRow key={item.id} id={item.id} name={item.name} animation={animation}>
              {(handle) => renderItem(item, i, handle)}
            </SortableRow>
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  )
}

type RowProps = {
  readonly id: string
  readonly name: string
  readonly animation: Animation
  readonly children: (handle: DragHandle) => ReactNode
}

const SortableRow = ({ id, name, animation, children }: RowProps) => {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id,
  })
  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      aria-label={`Reorder ${name}`}
      className="-ml-1 flex h-9 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-muted active:cursor-grabbing"
    >
      <GripVertical className="size-4" aria-hidden />
    </button>
  )
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={isDragging ? 'relative z-10 rounded-xl opacity-90 shadow-lg' : undefined}
    >
      {/* dnd-kit owns the li transform; Motion animates mount and size changes on the inner box only. */}
      {animation === 'cards' ? (
        <motion.div layout={transform ? false : 'size'} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          {children(handle)}
        </motion.div>
      ) : (
        children(handle)
      )}
    </li>
  )
}
