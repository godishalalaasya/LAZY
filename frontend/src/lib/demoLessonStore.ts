import { recentLessons } from '../data/mock'
import { buildSeedLessons } from '../data/mockLessons'
import { parseSourceReferences } from './documentSources'
import { parseLessonState } from './lessonState'
import type { LessonDetail, LessonSummary } from '../types/lesson'

/**
 * Browser-only lesson store used in demo mode.
 *
 * When `frontend/.env` has real Supabase credentials, `lessonService.ts` uses
 * Supabase instead and this file is unused. Without credentials the app stays
 * clickable: lessons live in `sessionStorage`, so a refresh keeps your chat and
 * current step, but closing the tab resets everything.
 */

const CUSTOM_LESSON_IDS_KEY = 'study-ai:custom-lesson-ids'
const lessonStateKey = (id: string) => `study-ai:lesson:${id}`

// Built once at module load: the hand-written lesson plus generic lessons that
// match the dashboard's recent lessons.
const seedLessons = buildSeedLessons()

function readJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null

  try {
    const raw = window.sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return

  try {
    window.sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
    // A full or blocked storage should never break a lesson.
  }
}

function readCustomLessonIds(): string[] {
  const ids = readJson<unknown>(CUSTOM_LESSON_IDS_KEY)
  return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : []
}

function isLessonDetail(value: unknown): value is LessonDetail {
  if (!value || typeof value !== 'object') return false

  const lesson = value as Partial<LessonDetail>
  return (
    typeof lesson.id === 'string' &&
    typeof lesson.title === 'string' &&
    typeof lesson.currentStep === 'number' &&
    Array.isArray(lesson.steps) &&
    lesson.steps.length > 0 &&
    Array.isArray(lesson.messages)
  )
}

/** Read a lesson snapshot that has actually been opened or changed. */
function readSavedLesson(id: string): LessonDetail | null {
  const saved = readJson<unknown>(lessonStateKey(id))
  return isLessonDetail(saved) ? saved : null
}

/**
 * Re-validate a stored lesson before it reaches the whiteboard.
 *
 * sessionStorage can hold data written by an older version of the app. Parsing
 * the steps here gives us the same safety as the Supabase path: unknown element
 * types become placeholders and a malformed step is rejected cleanly.
 */
function prepareLesson(lesson: LessonDetail): LessonDetail | null {
  const steps = parseLessonState({ steps: lesson.steps })
  if (!steps) return null

  const currentStep = Math.min(Math.max(lesson.currentStep, 1), steps.length)

  // `sessionStorage` may hold messages from before citations existed, or junk.
  // Validate the page references before React renders them.
  const messages = lesson.messages.map((message) => ({
    ...message,
    sources: parseSourceReferences(message.sources),
  }))

  return { ...lesson, currentStep, steps, messages }
}

/** Load a saved copy first, then fall back to the seeded lesson. */
export function loadLesson(id: string): LessonDetail | null {
  const lesson =
    readSavedLesson(id) ?? seedLessons.find((seed) => seed.id === id) ?? null

  return lesson ? prepareLesson(lesson) : null
}

/** Save the whole lesson snapshot after a message or step change. */
export function saveLesson(lesson: LessonDetail): void {
  writeJson(lessonStateKey(lesson.id), lesson)

  const isSeed = seedLessons.some((seed) => seed.id === lesson.id)
  if (isSeed) return

  const ids = readCustomLessonIds()
  if (!ids.includes(lesson.id)) {
    writeJson(CUSTOM_LESSON_IDS_KEY, [lesson.id, ...ids])
  }
}

function toSummary(lesson: LessonDetail, lastOpened: string): LessonSummary {
  const totalSteps = lesson.steps.length
  const progress = Math.round((lesson.currentStep / totalSteps) * 100)

  return {
    id: lesson.id,
    title: lesson.title,
    subject: lesson.subject,
    mode: lesson.mode,
    progress,
    step: lesson.currentStep,
    totalSteps,
    lastOpened,
  }
}

/**
 * Recent lessons for the dashboard: custom lessons first, then the seeded
 * lessons, with any saved step progress applied.
 */
export function getLessonSummaries(): LessonSummary[] {
  const custom = readCustomLessonIds()
    .map((id) => loadLesson(id))
    .filter((lesson): lesson is LessonDetail => lesson !== null)
    .map((lesson) => toSummary(lesson, 'Just now'))

  const seeded = recentLessons.map((summary) => {
    const saved = readSavedLesson(summary.id)
    const prepared = saved ? prepareLesson(saved) : null
    if (!prepared) return summary
    return { ...toSummary(prepared, 'Just now'), title: summary.title }
  })

  return [...custom, ...seeded]
}
