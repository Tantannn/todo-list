import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react'

const LONG_PRESS_MS = 500
const MOVE_TOLERANCE_PX = 10

/** Touch-only long press; the click that follows a long press is swallowed. */
export const useLongPress = (onLongPress: (x: number, y: number) => void) => {
  const timer = useRef<number | undefined>(undefined)
  const startX = useRef(0)
  const startY = useRef(0)
  const fired = useRef(false)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const cancel = () => {
    window.clearTimeout(timer.current)
    timer.current = undefined
  }

  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return
      fired.current = false
      startX.current = e.clientX
      startY.current = e.clientY
      timer.current = window.setTimeout(() => {
        timer.current = undefined
        fired.current = true
        onLongPress(startX.current, startY.current)
      }, LONG_PRESS_MS)
    },
    onPointerMove: (e: PointerEvent) => {
      if (timer.current === undefined) return
      const dx = e.clientX - startX.current
      const dy = e.clientY - startY.current
      if (dx * dx + dy * dy > MOVE_TOLERANCE_PX * MOVE_TOLERANCE_PX) cancel()
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onClickCapture: (e: MouseEvent) => {
      if (!fired.current) return
      fired.current = false
      e.preventDefault()
      e.stopPropagation()
    },
  }
}
