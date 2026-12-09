import { createContext, useContext } from 'react'

export type Shell = {
  /** Opens the drawer on mobile, collapses/expands the sidebar on desktop. */
  readonly toggleSidebar: () => void
}

export const ShellContext = createContext<Shell | null>(null)

export const useShell = (): Shell => {
  const shell = useContext(ShellContext)
  if (!shell) throw new Error('useShell outside AppShell')
  return shell
}
