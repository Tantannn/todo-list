import { useEffect, useState } from 'react'

/** Current time, refreshed every second while `active`. For clocks/countdowns, not animation. */
export const useTick = (active = true): number => {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [active])

  return now
}
