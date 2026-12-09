import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai'
import { RRule } from 'rrule'
import { z } from 'zod'
import { app } from '@/core/firebase'

// All Gemini calls go through Firebase AI Logic: no API key ships in the web bundle or APK.
const MODEL = import.meta.env.VITE_GEMINI_MODEL || 'gemini-3.6-flash'

export type AiError = 'offline' | 'invalidResponse' | 'failed' | 'aborted'
export type AiResult<T> = { ok: true; value: T } | { ok: false; error: AiError; message: string }

const ERROR_MESSAGES = {
  offline: 'AI needs an internet connection.',
  invalidResponse: 'AI returned something unexpected. Try rephrasing.',
  failed: 'AI request failed. Try again.',
  aborted: 'Cancelled.',
} satisfies Record<AiError, string>

const fail = <T,>(error: AiError): AiResult<T> => ({ ok: false, error, message: ERROR_MESSAGES[error] })

let ai: ReturnType<typeof getAI> | null = null
const jsonModel = (schema: z.ZodType) => {
  ai ??= getAI(app, { backend: new GoogleAIBackend() })
  // Gemini accepts a JSON Schema subset; drop the meta "$schema" key zod adds.
  const responseJsonSchema: Record<string, unknown> = { ...z.toJSONSchema(schema) }
  delete responseJsonSchema.$schema
  return getGenerativeModel(ai, {
    model: MODEL,
    generationConfig: { responseMimeType: 'application/json', responseJsonSchema },
  })
}

/** One structured-output call: schema drives both the model's output format and our validation. */
const generateJson = async <S extends z.ZodType>(
  schema: S,
  prompt: string,
  signal?: AbortSignal,
): Promise<AiResult<z.infer<S>>> => {
  if (!navigator.onLine) return fail('offline')
  try {
    const result = await jsonModel(schema).generateContent(prompt, { signal })
    const parsed = schema.safeParse(JSON.parse(result.response.text()))
    if (!parsed.success) {
      console.warn('[ai] schema mismatch', parsed.error)
      return fail('invalidResponse')
    }
    return { ok: true, value: parsed.data }
  } catch (err) {
    if (signal?.aborted) return fail('aborted')
    if (err instanceof SyntaxError) return fail('invalidResponse')
    console.error('[ai] request failed', err)
    return fail('failed')
  }
}

// ---------- Smart Quick-Add ----------

const parsedTaskSchema = z.object({
  title: z.string().min(1),
  dueDate: z.string().nullable(),
  priority: z.enum(['none', 'low', 'medium', 'high']),
  listName: z.string().nullable(),
  rrule: z.string().nullable(),
})

export type ParsedTask = z.infer<typeof parsedTaskSchema>

const pad = (n: number) => String(n).padStart(2, '0')

/** Local time with offset, e.g. 2026-12-09T10:30:00+07:00 — the model needs the user's wall clock. */
const localIsoWithOffset = (d: Date): string => {
  const offsetMin = -d.getTimezoneOffset()
  const sign = offsetMin >= 0 ? '+' : '-'
  const abs = Math.abs(offsetMin)
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}:00${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
  )
}

/** Model output → app formats. Invalid dates/rules are dropped rather than saved. */
const normalizeDueDate = (value: string | null): string | null => {
  if (!value) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

const normalizeRrule = (value: string | null): string | null => {
  if (!value) return null
  const rule = value.trim().replace(/^RRULE:/i, '')
  try {
    RRule.fromString(rule)
    return rule
  } catch {
    return null
  }
}

export const parseQuickAdd = async (
  text: string,
  listNames: readonly string[],
  now = new Date(),
  signal?: AbortSignal,
): Promise<AiResult<ParsedTask>> => {
  const prompt = `You turn a short task description into structured data.
Current local date/time: ${localIsoWithOffset(now)} (${now.toLocaleDateString('en-US', { weekday: 'long' })}).
Existing lists: ${listNames.length ? listNames.map((n) => JSON.stringify(n)).join(', ') : '(none)'}.

Rules:
- title: the task itself, without the date/time/priority/list/repeat words.
- dueDate: null if no date is mentioned. If a date but no time: "YYYY-MM-DD". If a time is mentioned: full ISO 8601 with the same UTC offset as the current local time.
- priority: "high" for urgent/important/!!!/p1, "medium" for p2, "low" for p3/someday, else "none".
- listName: only one of the existing lists (exact spelling) if the text clearly refers to it, else null.
- rrule: an RFC 5545 RRULE value without the "RRULE:" prefix (e.g. "FREQ=WEEKLY;BYDAY=MO,WE") if the task repeats, else null.

Text: ${JSON.stringify(text)}`

  const result = await generateJson(parsedTaskSchema, prompt, signal)
  if (!result.ok) return result
  return {
    ok: true,
    value: {
      ...result.value,
      title: result.value.title.trim() || text,
      dueDate: normalizeDueDate(result.value.dueDate),
      rrule: normalizeRrule(result.value.rrule),
    },
  }
}

// ---------- Subtask breakdown ----------

export const MIN_AI_SUBTASKS = 3
export const MAX_AI_SUBTASKS = 6

const breakdownSchema = z.object({
  subtasks: z.array(z.string().min(1)).min(1),
})

export const breakDownTask = async (
  title: string,
  notes: string,
  signal?: AbortSignal,
): Promise<AiResult<string[]>> => {
  const prompt = `Break this task into ${MIN_AI_SUBTASKS}-${MAX_AI_SUBTASKS} concrete, actionable subtasks.
Each subtask: short imperative phrase (max ~8 words), in the same language as the task, in a sensible order.
Do not repeat the task title itself.

Task: ${JSON.stringify(title)}
Notes: ${JSON.stringify(notes || '(none)')}`

  const result = await generateJson(breakdownSchema, prompt, signal)
  if (!result.ok) return result
  const steps = result.value.subtasks.map((s) => s.trim()).filter(Boolean).slice(0, MAX_AI_SUBTASKS)
  return steps.length > 0 ? { ok: true, value: steps } : fail('invalidResponse')
}
