import { useEffect, useRef, useState } from 'react'

type Pending<T> = {
  readonly value: T
  readonly commit: (value: T) => void
  readonly timer: ReturnType<typeof setTimeout>
}

/**
 * Local draft that commits after `delayMs` of quiet, on `flush()` (e.g. blur) and on unmount.
 * `draft` is null when nothing is pending, so callers fall back to the saved value.
 */
export const useDebouncedDraft = <T>(delayMs = 500) => {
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
    return () => {
      const p = box.current
      if (!p) return
      clearTimeout(p.timer)
      box.current = null
      p.commit(p.value)
    }
  }, [])

  return { draft, set, flush, cancel }
}
