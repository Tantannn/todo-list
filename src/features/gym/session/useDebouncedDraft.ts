import { useEffect, useRef, useState } from 'react'

type Pending<T> = {
  readonly value: T
  readonly commit: (value: T) => void
  readonly timer: ReturnType<typeof setTimeout>
}

/** Long enough that a burst of edits (tabbing through sets) becomes one write. */
export const DRAFT_DELAY_MS = 10_000

/**
 * Local draft that commits after `delayMs` of quiet, on `flush()` (e.g. blur), when the app is
 * hidden (tab switch, Android backgrounding: a kill can follow) and on unmount.
 * `draft` is null when nothing is pending, so callers fall back to the saved value.
 */
export const useDebouncedDraft = <T>(delayMs = DRAFT_DELAY_MS) => {
  const pending = useRef<Pending<T> | null>(null)
  const [draft, setDraft] = useState<T | null>(null)

  const flush = () => {
    const p = pending.current
    if (!p) return
    clearTimeout(p.timer)
    pending.current = null
    p.commit(p.value)
    setDraft(null)
  }

  const cancel = () => {
    if (pending.current) clearTimeout(pending.current.timer)
    pending.current = null
    setDraft(null)
  }

  /** `commit` is captured with the value, so it sees the props of the render that produced the value. */
  const set = (value: T, commit: (value: T) => void) => {
    if (pending.current) clearTimeout(pending.current.timer)
    pending.current = { value, commit, timer: setTimeout(flush, delayMs) }
    setDraft(value)
  }

  useEffect(() => {
    const box = pending
    const commitPending = () => {
      const p = box.current
      if (!p) return
      clearTimeout(p.timer)
      box.current = null
      p.commit(p.value)
    }
    const onHide = () => {
      if (document.visibilityState !== 'hidden' || !box.current) return
      commitPending()
      setDraft(null)
    }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', commitPending)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', commitPending)
      commitPending()
    }
  }, [])

  return { draft, set, flush, cancel }
}
