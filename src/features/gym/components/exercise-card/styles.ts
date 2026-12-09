/** Shared look of the dense set tables in the Day editor and the active session. */
export const NUM_INPUT =
  'h-9 w-full rounded-md bg-surface-2 text-center text-sm tabular-nums outline-none focus:ring-2 focus:ring-accent [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
export const SET_BADGE =
  'mx-auto flex size-6 items-center justify-center rounded-md bg-surface-2 text-xs font-semibold text-muted tabular-nums'
export const TABLE_HEAD = 'text-center text-[11px] font-semibold tracking-wide text-muted uppercase'
/** Hidden until hover/focus; touch users swipe the row instead. */
export const ROW_REMOVE =
  'flex size-7 items-center justify-center rounded text-muted opacity-0 group-hover:opacity-100 hover:text-danger focus-visible:opacity-100'
export const ADD_SET_BTN =
  'flex h-9 w-full items-center justify-center gap-1 rounded-lg text-sm text-accent hover:bg-surface-2 disabled:opacity-50'
export const CARD = 'space-y-2 rounded-xl bg-surface p-3'

export const ROW_MOTION = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: 'auto' },
  exit: { opacity: 0, height: 0 },
  transition: { duration: 0.18 },
} as const
