import { useUid } from '@/features/auth'
import { createRoutine, writeRoutineOrder } from '../../data/gymRepo'
import { reorderById } from '../../routines/routineLogic'
import type { SessionSource } from '../../session/sessionLogic'
import type { GymLocation, Routine } from '../../types'
import { SortableList } from '../exercise-card/SortableList'
import { NameQuickAdd } from './NameQuickAdd'
import { RoutineGroup } from './RoutineGroup'
import { useCollapsedRoutines } from './useCollapsedRoutines'

type Props = {
  readonly routines: readonly Routine[]
  readonly selected: GymLocation
  /** Page header "+" opened the new-routine input. */
  readonly adding: boolean
  readonly onCloseAdd: () => void
  readonly onOpenDay: (routineId: string, dayId: string) => void
  readonly onStart: (source: SessionSource) => void
}

/** Routines as collapsible groups (task-section look), their days as rows. */
export const RoutineList = ({ routines, selected, adding, onCloseAdd, onOpenDay, onStart }: Props) => {
  const uid = useUid()
  const collapse = useCollapsedRoutines()

  return (
    <div className="space-y-3">
      {adding && (
        <NameQuickAdd
          label="New routine name"
          placeholder="Add routine, e.g. Push Pull Legs"
          onAdd={(name) => createRoutine(uid, name)}
          onClose={onCloseAdd}
        />
      )}
      {routines.length === 0 && !adding && (
        <p className="p-6 text-center text-muted">No routines yet. Tap + above to create one.</p>
      )}
      <SortableList
        items={routines}
        label="Routines"
        animation="none"
        onReorder={(activeId, overId) =>
          writeRoutineOrder(uid, reorderById(routines, activeId, overId).map((r) => r.id))
        }
        renderItem={(r, _i, handle) => (
          <RoutineGroup
            routine={r}
            handle={handle}
            selectedDayId={selected.routineId === r.id ? selected.dayId : undefined}
            collapsed={collapse.isCollapsed(r.id)}
            onCollapse={(value) => collapse.setCollapsed(r.id, value)}
            onOpenDay={(dayId) => onOpenDay(r.id, dayId)}
            onStart={(day) => onStart({ routine: r, day })}
          />
        )}
      />
    </div>
  )
}
