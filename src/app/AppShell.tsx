import { Outlet } from '@tanstack/react-router'
import { useState } from 'react'
import { toDayKey } from '@/core/dates'
import { toRemindableHabits, useHabits } from '@/features/habits/data'
import { useHabitReminderSync, useTaskReminderSync } from '@/features/reminders'
import { isActive, useSubtaskMigration, useTasks, useTrashPurge } from '@/features/tasks'
import { NavRail } from './rail/NavRail'
import { Sidebar } from './sidebar/Sidebar'
import { useIsTaskSection } from './rail/useIsTaskSection'
import { ShellContext } from './shellContext'

const isDesktop = () => matchMedia('(min-width: 1024px)').matches

export const AppShell = () => {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const inTasks = useIsTaskSection()
  const tasks = useTasks().data
  useTaskReminderSync(tasks?.map((t) => ({ id: t.id, title: t.title, dueDate: t.dueDate, isActive: isActive(t) })))
  useTrashPurge(tasks)
  const habits = useHabits().data
  useHabitReminderSync(habits && toRemindableHabits(habits, toDayKey(new Date())))
  useSubtaskMigration(tasks)

  const shell = {
    toggleSidebar: () => (isDesktop() ? setCollapsed((c) => !c) : setDrawerOpen((o) => !o)),
  }

  return (
    <ShellContext value={shell}>
      <div className="flex h-full">
        {/* Desktop: rail always; list panel only in the Tasks section, collapsible */}
        <aside className="hidden shrink-0 lg:flex print:hidden">
          <NavRail onNavigate={() => {}} />
          {inTasks && !collapsed && (
            <div className="w-64 border-r border-line bg-surface">
              <Sidebar onNavigate={() => {}} />
            </div>
          )}
        </aside>
        {/* Mobile: slide-out drawer */}
        <div
          className={`fixed inset-0 z-30 lg:hidden print:hidden ${drawerOpen ? '' : 'pointer-events-none'}`}
          aria-hidden={!drawerOpen}
          inert={!drawerOpen}
        >
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
            className={`absolute inset-0 bg-black/40 transition-opacity ${drawerOpen ? 'opacity-100' : 'opacity-0'}`}
          />
          <aside
            className={`absolute inset-y-0 left-0 flex max-w-[85%] bg-surface shadow-xl transition-transform ${inTasks ? 'w-80' : ''} ${drawerOpen ? 'translate-x-0' : '-translate-x-full'}`}
          >
            <NavRail onNavigate={() => setDrawerOpen(false)} />
            {inTasks && (
              <div className="min-w-0 flex-1">
                <Sidebar onNavigate={() => setDrawerOpen(false)} />
              </div>
            )}
          </aside>
        </div>
        <main className="flex min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </ShellContext>
  )
}
