import type { Priority } from '../types'

export const PRIORITY_TEXT = {
  high: 'text-prio-high',
  medium: 'text-prio-medium',
  low: 'text-prio-low',
  none: 'text-prio-none',
} satisfies Record<Priority, string>
