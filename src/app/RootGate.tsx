import { LoginPage, useAuthState } from '@/features/auth'
import { AppShell } from './AppShell'

export const RootGate = () => {
  const auth = useAuthState()
  switch (auth.status) {
    case 'loading':
      return <p className="p-8 text-center text-muted">Loading…</p>
    case 'signedOut':
      return <LoginPage />
    case 'signedIn':
      return <AppShell />
  }
}
