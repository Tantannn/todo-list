import type { DatesSetArg, EventClickArg, EventDropArg } from '@fullcalendar/core'
import interactionPlugin from '@fullcalendar/interaction'
import dayGridPlugin from '@fullcalendar/daygrid'
import FullCalendar from '@fullcalendar/react'
import timeGridPlugin from '@fullcalendar/timegrid'
import { Menu } from 'lucide-react'
import { useState } from 'react'
import { useLists } from '@/features/lists'
import { useUid } from '@/features/auth'
import { TaskDetail, updateTask, useTasks } from '@/features/tasks'
import { dropDueDate, monthOfRange, tasksToEvents, type MonthKey } from '../calendarLogic'
import './calendar.css'

type Props = {
  /** Month in view, 'YYYY-MM'. Owned by the caller (e.g. a `?month=` search param). */
  readonly month: MonthKey
  readonly onMonthChange: (month: MonthKey) => void
  readonly onMenu: () => void
}

const PLUGINS = [dayGridPlugin, timeGridPlugin, interactionPlugin]
const TOOLBAR = {
  left: 'prev,next today',
  center: 'title',
  right: 'dayGridMonth,timeGridWeek,timeGridDay',
}

export const CalendarPage = ({ month, onMonthChange, onMenu }: Props) => {
  const uid = useUid()
  const tasks = useTasks()
  const lists = useLists()
  const [openTaskId, setOpenTaskId] = useState<string | null>(null)

  const events = tasksToEvents(tasks.data ?? [])
  const openTask = tasks.data?.find((t) => t.id === openTaskId)

  const handleDatesSet = ({ start, end }: DatesSetArg) => {
    const visible = monthOfRange(start, end)
    if (visible !== month) onMonthChange(visible)
  }
  const handleEventDrop = ({ event, revert }: EventDropArg) => {
    if (!event.start) return revert()
    updateTask(uid, event.id, { dueDate: dropDueDate(event.start, event.allDay) })
  }
  const handleEventClick = ({ event, jsEvent }: EventClickArg) => {
    jsEvent.preventDefault()
    setOpenTaskId(event.id)
  }

  const status = (() => {
    if (tasks.isPending) return <p className="px-2 text-muted">Loading tasks...</p>
    if (tasks.isError) return <p className="px-2 text-danger">Could not load tasks.</p>
    if (events.length === 0) return <p className="px-2 text-muted">No tasks with due dates yet.</p>
    return null
  })()

  return (
    <>
      <section className="pt-safe flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-1 px-2 py-2">
          <button
            type="button"
            onClick={onMenu}
            aria-label="Toggle sidebar"
            className="flex size-11 lg:hidden items-center justify-center rounded-lg hover:bg-surface-2"
          >
            <Menu className="size-5" aria-hidden />
          </button>
          <h1 className="flex-1 text-xl font-semibold">Calendar</h1>
        </header>
        {status}
        <div className="cal-root mx-auto w-full max-w-5xl flex-1 overflow-y-auto px-2 pb-6 lg:px-4">
          <FullCalendar
            plugins={PLUGINS}
            initialView="dayGridMonth"
            initialDate={`${month}-01`}
            firstDay={1}
            headerToolbar={TOOLBAR}
            height="auto"
            nowIndicator
            dayMaxEvents
            events={events.map((e) => ({ ...e, classNames: [...e.classNames] }))}
            eventClick={handleEventClick}
            eventDrop={handleEventDrop}
            eventDurationEditable={false}
            datesSet={handleDatesSet}
          />
        </div>
      </section>

      {openTask && (
        <aside
          key={openTask.id}
          role="dialog"
          aria-label="Task details"
          tabIndex={-1}
          autoFocus
          onKeyDown={(e) => e.key === 'Escape' && setOpenTaskId(null)}
          className="pt-safe pb-safe outline-none fixed inset-0 z-20 bg-surface lg:static lg:z-auto lg:w-96 lg:shrink-0 lg:border-l lg:border-line"
        >
          <TaskDetail task={openTask} lists={lists.data ?? []} onOpen={setOpenTaskId} onClose={() => setOpenTaskId(null)} />
        </aside>
      )}
    </>
  )
}
