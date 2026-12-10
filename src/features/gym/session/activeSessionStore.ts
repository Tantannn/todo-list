import { useSyncExternalStore } from 'react'
import { activeSessionSchema, type ActiveSession } from '../types'

// The in-progress workout is device-local (survives reload / app kill) and per user.
// Memory is the source of truth; localStorage is best-effort persistence.
const memory = new Map<string, ActiveSession | null>()
const listeners = new Set<() => void>()
const storageKey = (uid: string) => `gym.activeSession.${uid}`

const load = (uid: string): ActiveSession | null => {
  try {
    const raw = localStorage.getItem(storageKey(uid))
    if (!raw) return null
    const parsed = activeSessionSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

const read = (uid: string): ActiveSession | null => {
  if (!memory.has(uid)) memory.set(uid, load(uid))
  return memory.get(uid) ?? null
}

export const setActiveSession = (uid: string, session: ActiveSession | null) => {
  memory.set(uid, session)
  try {
    if (session) localStorage.setItem(storageKey(uid), JSON.stringify(session))
    else localStorage.removeItem(storageKey(uid))
  } catch {
    /* storage unavailable: session lives in memory only */
  }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export const useActiveSession = (uid: string): ActiveSession | null =>
  useSyncExternalStore(subscribe, () => read(uid))

/** Non-reactive read, for event handlers. */
export const getActiveSession = (uid: string): ActiveSession | null => read(uid)
