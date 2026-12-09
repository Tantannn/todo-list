import { onAuthStateChanged, type User } from 'firebase/auth'
import { useSyncExternalStore } from 'react'
import { auth } from '@/core/firebase'

export type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; user: User }

let state: AuthState = { status: 'loading' }
const listeners = new Set<() => void>()

onAuthStateChanged(auth, (user) => {
  state = user ? { status: 'signedIn', user } : { status: 'signedOut' }
  listeners.forEach((l) => l())
})

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export const useAuthState = (): AuthState => useSyncExternalStore(subscribe, () => state)

/** For components rendered only inside the signed-in shell. */
export const useUid = (): string => {
  const s = useAuthState()
  if (s.status !== 'signedIn') throw new Error('useUid used outside signed-in tree')
  return s.user.uid
}
