import { disableNetwork, enableNetwork, waitForPendingWrites } from 'firebase/firestore'
import { useSyncExternalStore } from 'react'
import { db } from './firebase'

export type SyncState = 'synced' | 'syncing' | 'offline'
export type ForceSyncResult = 'synced' | 'offline' | 'timeout'

const FORCE_TIMEOUT_MS = 15_000

// Per listened collection: does its latest snapshot carry local writes not yet on the server?
const pendingByKey = new Map<string, boolean>()
const listeners = new Set<() => void>()
let online = navigator.onLine
let forcing = false

const compute = (): SyncState => {
  if (!online) return 'offline'
  if (forcing || [...pendingByKey.values()].some(Boolean)) return 'syncing'
  return 'synced'
}

let state = compute()

const emit = () => {
  const next = compute()
  if (next === state) return
  state = next
  listeners.forEach((l) => l())
}

// Connectivity events, not key input: app-lifetime, like the Firestore client itself.
window.addEventListener('online', () => {
  online = true
  emit()
})
window.addEventListener('offline', () => {
  online = false
  emit()
})

export const reportPendingWrites = (key: string, pending: boolean) => {
  pendingByKey.set(key, pending)
  emit()
}

export const clearPendingWrites = (key: string) => {
  pendingByKey.delete(key)
  emit()
}

const timeout = () => new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), FORCE_TIMEOUT_MS))

/**
 * TickTick-style manual sync: reconnect (listeners re-fetch from the server) and wait until queued
 * writes are acknowledged. navigator.onLine can be wrong, so the wait is capped.
 */
export const forceSync = async (): Promise<ForceSyncResult> => {
  if (!online) return 'offline'
  forcing = true
  emit()
  try {
    await disableNetwork(db)
    await enableNetwork(db)
    return await Promise.race([waitForPendingWrites(db).then(() => 'synced' as const), timeout()])
  } finally {
    forcing = false
    emit()
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export const useSyncState = (): SyncState => useSyncExternalStore(subscribe, () => state)
