import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth'
import { CheckSquare } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { auth } from '@/core/firebase'
import { authErrorMessage } from './authErrors'

type Mode = 'signIn' | 'signUp'

const INPUT = 'h-11 w-full rounded-lg border border-line bg-bg px-3 outline-none focus:border-accent'

export const LoginPage = () => {
  const [mode, setMode] = useState<Mode>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const fn = mode === 'signIn' ? signInWithEmailAndPassword : createUserWithEmailAndPassword
      await fn(auth, email.trim(), password)
    } catch (err) {
      setError(authErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const submitLabel = mode === 'signIn' ? 'Sign in' : 'Sign up'

  return (
    <main className="pt-safe pb-safe flex min-h-full items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl bg-surface p-6 shadow-sm">
        <div className="flex items-center gap-2 text-xl font-semibold">
          <CheckSquare className="text-accent" aria-hidden /> Todo
        </div>
        <h1 className="text-lg">{mode === 'signIn' ? 'Sign in' : 'Create account'}</h1>
        <label className="block space-y-1">
          <span className="text-sm text-muted">Email</span>
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={INPUT}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-muted">Password</span>
          <input
            type="password"
            autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={INPUT}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="h-11 w-full rounded-lg bg-accent font-medium text-white disabled:opacity-60"
        >
          {busy ? 'Please wait…' : submitLabel}
        </button>
        <button
          type="button"
          onClick={() => setMode(mode === 'signIn' ? 'signUp' : 'signIn')}
          className="h-11 w-full text-sm text-accent"
        >
          {mode === 'signIn' ? 'No account? Create one' : 'Have an account? Sign in'}
        </button>
      </form>
    </main>
  )
}
