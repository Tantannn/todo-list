export const VIEWPORT_MARGIN = 8

/** Clamp to the viewport once the menu's size is known (computed position = inline style). */
export const place = (el: HTMLDivElement, x: number, y: number, direction: Direction = 'down') => {
  const { width, height } = el.getBoundingClientRect()
  const top = direction === 'up' ? y - height : y
  el.style.left = `${Math.max(VIEWPORT_MARGIN, Math.min(x, window.innerWidth - width - VIEWPORT_MARGIN))}px`
  el.style.top = `${Math.max(VIEWPORT_MARGIN, Math.min(top, window.innerHeight - height - VIEWPORT_MARGIN))}px`
}

/** 'up': (x, y) is the menu's bottom-left corner (menus opened from a bottom bar). */
export type Direction = 'down' | 'up'
