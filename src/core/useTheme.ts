import { useSyncExternalStore } from 'react'

type Theme = 'light' | 'dark'
const KEY = 'theme'

const readInitial = (): Theme => {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    /* storage unavailable: fall through to system preference */
  }
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

// One module-level store so every toggle (desktop rail, mobile drawer) sees the same theme.
let theme: Theme = readInitial()
document.documentElement.classList.toggle('dark', theme === 'dark')
const listeners = new Set<() => void>()

const setTheme = (next: Theme) => {
  theme = next
  document.documentElement.classList.toggle('dark', next === 'dark')
  try {
    localStorage.setItem(KEY, next)
  } catch {
    /* non-critical */
  }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export const useTheme = () => {
  const current = useSyncExternalStore(subscribe, () => theme)
  const toggle = () => setTheme(current === 'dark' ? 'light' : 'dark')
  return { theme: current, toggle }
}
