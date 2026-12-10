import { matchesExercise } from '../exercises/exerciseLogic'
import { reorderById, type ExercisePick } from '../routines/routineLogic'
import {
  DEFAULT_REST_SEC,
  MAX_REST_SEC,
  type ActiveSession,
  type ExerciseRef,
  type Routine,
  type RoutineDay,
  type Workout,
  type WorkoutExercise,
  type WorkoutSet,
} from '../types'

type NewId = () => string
const defaultId: NewId = () => crypto.randomUUID()

const emptySet = (newId: NewId): WorkoutSet => ({
  id: newId(),
  weightKg: null,
  reps: null,
  durationSec: null,
  distanceM: null,
  isDone: false,
})

export type SessionSource = { readonly routine: Routine; readonly day: RoutineDay }

/** Sets are prefilled from the day's per-set targets. */
export const startSession = (source: SessionSource | null, now = new Date(), newId = defaultId): ActiveSession => ({
  id: newId(),
  name: source ? `${source.routine.name} · ${source.day.name}` : 'Workout',
  routineId: source?.routine.id ?? null,
  dayId: source?.day.id ?? null,
  startedAt: now.toISOString(),
  exercises: (source?.day.exercises ?? []).map((e) => ({
    id: newId(),
    exerciseId: e.exerciseId,
    name: e.name,
    restSec: e.restSec,
    sets: e.sets.map((s) => ({ ...emptySet(newId), weightKg: s.kg, reps: s.reps, durationSec: s.durationSec, distanceM: s.distanceM })),
  })),
})

const mapExercise = (s: ActiveSession, exId: string, fn: (e: WorkoutExercise) => WorkoutExercise): ActiveSession => ({
  ...s,
  exercises: s.exercises.map((e) => (e.id === exId ? fn(e) : e)),
})

export const addExercises = (s: ActiveSession, picks: readonly ExercisePick[], newId = defaultId): ActiveSession => ({
  ...s,
  exercises: [
    ...s.exercises,
    ...picks.map((p) => ({
      id: newId(),
      exerciseId: p.exerciseId,
      name: p.name,
      restSec: DEFAULT_REST_SEC,
      sets: [emptySet(newId)],
    })),
  ],
})

export const removeExercise = (s: ActiveSession, exId: string): ActiveSession => ({
  ...s,
  exercises: s.exercises.filter((e) => e.id !== exId),
})

/** Swap the exercise but keep its sets (ticked ones included). PREVIOUS follows the new exerciseId. */
export const replaceSessionExercise = (s: ActiveSession, exId: string, pick: ExercisePick): ActiveSession =>
  mapExercise(s, exId, (e) => ({ ...e, exerciseId: pick.exerciseId, name: pick.name }))

/** Drag-and-drop drop: move exercise `activeId` to where `overId` sits. */
export const reorderSessionExercises = (s: ActiveSession, activeId: string, overId: string): ActiveSession => ({
  ...s,
  exercises: reorderById(s.exercises, activeId, overId),
})

export const setRestSec = (s: ActiveSession, exId: string, restSec: number): ActiveSession =>
  mapExercise(s, exId, (e) => ({ ...e, restSec: Math.min(MAX_REST_SEC, Math.max(0, Math.round(restSec))) }))

/** New set copies the previous set's weight/reps — the common case is repeating it. */
export const addSet = (s: ActiveSession, exId: string, newId = defaultId): ActiveSession =>
  mapExercise(s, exId, (e) => {
    const prev = e.sets.at(-1)
    return { ...e, sets: [...e.sets, {
            ...emptySet(newId),
            weightKg: prev?.weightKg ?? null,
            reps: prev?.reps ?? null,
            durationSec: prev?.durationSec ?? null,
            distanceM: prev?.distanceM ?? null,
          }] }
  })

export const updateSet = (
  s: ActiveSession,
  exId: string,
  setId: string,
  patch: Partial<Omit<WorkoutSet, 'id'>>,
): ActiveSession =>
  mapExercise(s, exId, (e) => ({ ...e, sets: e.sets.map((set) => (set.id === setId ? { ...set, ...patch } : set)) }))

export const removeSet = (s: ActiveSession, exId: string, setId: string): ActiveSession =>
  mapExercise(s, exId, (e) => ({ ...e, sets: e.sets.filter((set) => set.id !== setId) }))

export const countUndoneSets = (s: ActiveSession): number =>
  s.exercises.reduce((n, e) => n + e.sets.filter((set) => !set.isDone).length, 0)

/** Keeps only done sets; exercises with none are dropped. */
export const finishSession = (s: ActiveSession, now = new Date()): Workout => ({
  ...s,
  exercises: s.exercises
    .map((e) => ({ ...e, sets: e.sets.filter((set) => set.isDone) }))
    .filter((e) => e.sets.length > 0),
  finishedAt: now.toISOString(),
  durationSec: Math.max(0, Math.round((now.getTime() - new Date(s.startedAt).getTime()) / 1000)),
})

/** Sets from the most recent workout that included this exercise. Workouts must be newest-first. */
export const lastPerformance = (workouts: readonly Workout[], ref: ExerciseRef): WorkoutSet[] | null => {
  for (const w of workouts) {
    const match = w.exercises.find((e) => matchesExercise(e, ref))
    if (match) return match.sets
  }
  return null
}

/** "60 × 10" for the set at the same position last time, else null. */
export const previousLabel = (
  lastSets: readonly WorkoutSet[] | null,
  index: number,
  format: (set: WorkoutSet) => string = (s) => `${s.weightKg ?? 0} × ${s.reps ?? 0}`,
): string | null => {
  const set = lastSets?.[index]
  if (!set) return null
  return format(set)
}

// --- Rest timer: deadline-based so it survives backgrounding ---

export type Rest = { readonly exerciseName: string; readonly endsAt: number }

export const startRest = (exerciseName: string, seconds: number, now = Date.now()): Rest => ({
  exerciseName,
  endsAt: now + seconds * 1000,
})

/** Shift the deadline; never earlier than now. */
export const adjustRest = (rest: Rest, deltaSec: number, now = Date.now()): Rest => ({
  ...rest,
  endsAt: Math.max(now, rest.endsAt + deltaSec * 1000),
})

export const restRemainingSec = (rest: Rest, now: number): number => Math.max(0, Math.ceil((rest.endsAt - now) / 1000))

export const formatSet = (set: WorkoutSet): string => `${set.weightKg ?? 0}kg × ${set.reps ?? 0}`

export const formatDuration = (sec: number): string => {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`
}

/** Number input text -> clamped value; empty or invalid -> null. */
export const parseBoundedNumber = (value: string, max: number, integer: boolean): number | null => {
  if (value.trim() === '') return null
  const n = Number(value)
  if (!Number.isFinite(n)) return null
  const clamped = Math.min(max, Math.max(0, n))
  return integer ? Math.round(clamped) : clamped
}
