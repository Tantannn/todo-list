import type {
  ActiveSession,
  Workout,
  WorkoutExercise,
  WorkoutSet,
  WorkoutTemplate,
} from './types'

type NewId = () => string
const defaultId: NewId = () => crypto.randomUUID()

const emptySet = (newId: NewId): WorkoutSet => ({ id: newId(), weightKg: null, reps: null, isDone: false })

export const startSession = (
  template: WorkoutTemplate | null,
  now = new Date(),
  newId = defaultId,
): ActiveSession => ({
  id: newId(),
  name: template?.name ?? 'Workout',
  templateId: template?.id ?? null,
  startedAt: now.toISOString(),
  exercises: (template?.exercises ?? []).map((e) => ({
    id: newId(),
    name: e.name,
    sets: Array.from({ length: e.sets }, () => emptySet(newId)),
  })),
})

const mapExercise = (
  s: ActiveSession,
  exerciseId: string,
  fn: (e: WorkoutExercise) => WorkoutExercise,
): ActiveSession => ({
  ...s,
  exercises: s.exercises.map((e) => (e.id === exerciseId ? fn(e) : e)),
})

export const addExercise = (s: ActiveSession, name: string, newId = defaultId): ActiveSession => ({
  ...s,
  exercises: [...s.exercises, { id: newId(), name, sets: [emptySet(newId)] }],
})

export const removeExercise = (s: ActiveSession, exerciseId: string): ActiveSession => ({
  ...s,
  exercises: s.exercises.filter((e) => e.id !== exerciseId),
})

/** New set copies the previous set's weight/reps — the common case is repeating it. */
export const addSet = (s: ActiveSession, exerciseId: string, newId = defaultId): ActiveSession =>
  mapExercise(s, exerciseId, (e) => {
    const prev = e.sets.at(-1)
    const set = { ...emptySet(newId), weightKg: prev?.weightKg ?? null, reps: prev?.reps ?? null }
    return { ...e, sets: [...e.sets, set] }
  })

export const updateSet = (
  s: ActiveSession,
  exerciseId: string,
  setId: string,
  patch: Partial<Omit<WorkoutSet, 'id'>>,
): ActiveSession =>
  mapExercise(s, exerciseId, (e) => ({
    ...e,
    sets: e.sets.map((set) => (set.id === setId ? { ...set, ...patch } : set)),
  }))

export const removeSet = (s: ActiveSession, exerciseId: string, setId: string): ActiveSession =>
  mapExercise(s, exerciseId, (e) => ({ ...e, sets: e.sets.filter((set) => set.id !== setId) }))

/** Keeps only done sets; exercises with none are dropped. */
export const finishSession = (s: ActiveSession, now = new Date()): Workout => ({
  ...s,
  exercises: s.exercises
    .map((e) => ({ ...e, sets: e.sets.filter((set) => set.isDone) }))
    .filter((e) => e.sets.length > 0),
  finishedAt: now.toISOString(),
  durationSec: Math.max(0, Math.round((now.getTime() - new Date(s.startedAt).getTime()) / 1000)),
})

const normalize = (name: string) => name.trim().toLowerCase()

/** Sets from the most recent workout that included this exercise. Workouts must be newest-first. */
export const lastPerformance = (workouts: readonly Workout[], exerciseName: string): WorkoutSet[] | null => {
  const key = normalize(exerciseName)
  for (const w of workouts) {
    const match = w.exercises.find((e) => normalize(e.name) === key)
    if (match) return match.sets
  }
  return null
}

/** Epoch ms when a rest of `seconds` ends. */
export const restDeadline = (seconds: number, now = Date.now()): number => now + seconds * 1000

export const formatSet =(set: WorkoutSet): string => `${set.weightKg ?? 0}kg × ${set.reps ?? 0}`

export const formatDuration = (sec: number): string => {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`
}
