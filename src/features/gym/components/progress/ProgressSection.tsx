import type { Workout } from '../../types'
import { ExerciseProgress } from './ExerciseProgress'
import { OverallProgress } from './OverallProgress'

export const ProgressSection = ({ workouts }: { readonly workouts: readonly Workout[] }) => {
  if (workouts.length === 0) return null
  return (
    <div className="space-y-3">
      <OverallProgress workouts={workouts} />
      <ExerciseProgress workouts={workouts} />
    </div>
  )
}
