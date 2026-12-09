import { Outlet } from '@tanstack/react-router'
import { useState } from 'react'
import { useTaskReminderSync } from '@/features/reminders'
import { useTasks } from '@/features/tasks'
import { Sidebar } from './Sidebar'
import { ShellContext } from './shellContext'

const isDesktop = () => matchMedia('(min-width: 1024px)').matches

export const AppShell = () => {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  useTaskReminderSync(useTasks().data)

  const shell = {
    toggleSidebar: () => (isDesktop() ? setCollapsed((c) => !c) : setDrawerOpen((o) => !o)),
  }

  return (
    <ShellContext value={shell}>
      <div className="flex h-full">
        {/* Desktop: static, collapsible */}
        {!collapsed && (
          <aside className="hidden w-64 shrink-0 border-r border-line bg-surface lg:block">
            <Sidebar onNavigate={() => {}} />
          </aside>
        )}
        {/* Mobile: slide-out drawer */}
        <div
          className={`fixed inset-0 z-30 lg:hidden ${drawerOpen ? '' : 'pointer-events-none'}`}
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
            className={`absolute inset-y-0 left-0 w-72 max-w-[85%] bg-surface shadow-xl transition-transform ${drawerOpen ? 'translate-x-0' : '-translate-x-full'}`}
          >
            <Sidebar onNavigate={() => setDrawerOpen(false)} />
          </aside>
        </div>
        <main className="flex min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </ShellContext>
  )
}
