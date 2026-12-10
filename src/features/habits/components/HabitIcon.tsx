import type { Habit } from '../types'

type Props = {
  readonly habit: Pick<Habit, 'icon' | 'name' | 'color'>
  readonly size: 'md' | 'lg'
}

const SIZE = { md: 'size-9 text-lg', lg: 'size-11 text-2xl' } satisfies Record<Props['size'], string>

/** The habit's emoji, or its first letter on the habit colour. */
export const HabitIcon = ({ habit, size }: Props) => {
  if (habit.icon) {
    return (
      <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-full bg-surface-2 ${SIZE[size]}`}>
        {habit.icon}
      </span>
    )
  }
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full bg-accent font-semibold text-white ${SIZE[size]}`}
      style={habit.color ? { backgroundColor: habit.color } : undefined}
    >
      {habit.name.charAt(0).toUpperCase()}
    </span>
  )
}
