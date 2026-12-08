import { createChatMessage, createCustomLesson } from '../data/mockLessons'
import { toLessonSteps } from '../lib/aiSchemas'
import { buildLessonIntro } from '../lib/lessonIntro'
import { parseSourceReferences } from '../lib/documentSources'
import {
  getLessonSummaries,
  loadLesson as loadDemoLesson,
  saveLesson as saveDemoLesson,
} from '../lib/demoLessonStore'
import { formatRelativeTime } from '../lib/formatDate'
import { parseLessonState } from '../lib/lessonState'
import type { LessonRow, MessageRow } from '../types/database'
import type {
  ChatMessage,
  CreateLessonInput,
  LessonDetail,
  LessonSummary,
} from '../types/lesson'
import { generateLessonPlan } from './aiService'
import { supabase } from './supabase'

/**
 * All lesson persistence goes through this file.
 *
 * With Supabase configured, lessons and messages are stored in Postgres and
 * protected by Row Level Security. Without it, the same functions use the
 * demo store so the UI can still be explored.
 *
 * Lesson plans come from the `generate-lesson` Edge Function (Phase 4) when
 * Supabase is configured, and from the mock helpers in demo mode.
 */

function getClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add your project URL and anon key to frontend/.env.')
  }
  return supabase
}

function describeDataError(error: { message: string } | null, fallback: string): Error {
  return new Error(error?.message ? `${fallback} (${error.message})` : fallback)
}

function toChatMessage(row: MessageRow): ChatMessage {
  return {
    id: row.id,
    role: row.role,
    content: row.content,
    sources: parseSourceReferences(row.sources),
    createdAt: row.created_at,
  }
}

/** Keep a step number inside the lesson's range, even after bad data. */
function clampStep(step: number, totalSteps: number): number {
  return Math.min(Math.max(step, 1), Math.max(totalSteps, 1))
}

/**
 * Load one lesson plus its messages.
 * Returns `null` when the lesson does not exist or does not belong to the user.
 */
export async function loadLesson(id: string): Promise<LessonDetail | null> {
  if (!supabase) return loadDemoLesson(id)

  const client = getClient()

  const { data: lessonData, error: lessonError } = await client
    .from('lessons')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (lessonError) throw describeDataError(lessonError, 'Could not load that lesson.')

  // RLS hides other students' lessons, so "not found" is the normal result.
  if (!lessonData) return null

  const lesson = lessonData as LessonRow
  const steps = parseLessonState(lesson.lesson_state)

  if (!steps) {
    console.warn(`Lesson ${id} has an invalid lesson_state and was not rendered.`)
    return null
  }

  const { data: messageData, error: messageError } = await client
    .from('messages')
    .select('*')
    .eq('lesson_id', id)
    .order('created_at', { ascending: true })

  if (messageError) {
    throw describeDataError(messageError, 'Could not load the lesson chat.')
  }

  return {
    id: lesson.id,
    title: lesson.title,
    subject: lesson.subject,
    topic: lesson.topic,
    mode: lesson.mode,
    difficulty: lesson.difficulty,
    currentStep: clampStep(lesson.current_step, steps.length),
    steps,
    messages: (messageData as MessageRow[]).map(toChatMessage),
  }
}

/** Create a lesson and save it with its tutor greeting. */
export async function createLesson(input: CreateLessonInput): Promise<LessonDetail> {
  // Demo mode keeps the hand-written lesson, so the UI works without a project.
  if (!supabase) {
    const content = createCustomLesson(input)
    saveDemoLesson(content)
    return content
  }

  // Phase 4: the Lesson Planner writes the steps with Gemini.
  const plan = await generateLessonPlan(input)
  const steps = toLessonSteps(plan)
  const intro = buildLessonIntro(input, steps[0])

  const client = getClient()
  const {
    data: { user },
  } = await client.auth.getUser()

  if (!user) throw new Error('Please sign in before creating a lesson.')

  const { data: lessonData, error: lessonError } = await client
    .from('lessons')
    .insert({
      user_id: user.id,
      title: plan.title,
      subject: input.subject,
      topic: input.topic,
      mode: input.mode,
      difficulty: input.difficulty,
      current_step: 1,
      // Steps live in `lesson_state`, separate from the chat messages.
      lesson_state: { steps },
    })
    .select()
    .single()

  if (lessonError) {
    throw describeDataError(lessonError, 'Could not save the generated lesson.')
  }

  const lesson = lessonData as LessonRow

  // Save the tutor's opening message.
  const { data: messageData, error: messageError } = await client
    .from('messages')
    .insert({
      lesson_id: lesson.id,
      role: 'tutor',
      content: intro,
    })
    .select()
    .single()

  if (messageError) {
    throw describeDataError(
      messageError,
      'The lesson was created, but its welcome message failed to save.',
    )
  }

  return {
    id: lesson.id,
    title: lesson.title,
    subject: lesson.subject,
    topic: lesson.topic,
    mode: lesson.mode,
    difficulty: lesson.difficulty,
    currentStep: lesson.current_step,
    steps,
    messages: [toChatMessage(messageData as MessageRow)],
  }
}

/** Save the current step (and its content) after the student moves around. */
export async function saveLessonProgress(lesson: LessonDetail): Promise<void> {
  if (!supabase) {
    saveDemoLesson(lesson)
    return
  }

  const { error } = await getClient()
    .from('lessons')
    .update({
      current_step: lesson.currentStep,
      lesson_state: { steps: lesson.steps },
    })
    .eq('id', lesson.id)

  if (error) throw describeDataError(error, 'Could not save your progress.')
}

/** Append one chat message and return it with its database id. */
export async function appendMessage(
  lessonId: string,
  role: ChatMessage['role'],
  content: string,
  sources: ChatMessage['sources'] = [],
): Promise<ChatMessage> {
  if (!supabase) {
    const current = loadDemoLesson(lessonId)
    if (!current) throw new Error('That lesson is no longer available.')

    const message = createChatMessage(role, content)
    const saved: ChatMessage = sources.length > 0 ? { ...message, sources } : message

    saveDemoLesson({
      ...current,
      messages: [...current.messages, saved],
    })
    return saved
  }

  const { data, error } = await getClient()
    .from('messages')
    .insert({
      lesson_id: lessonId,
      role,
      content,
      // Older databases may not have the Phase 7 column yet. Sending only when
      // needed keeps ordinary replies working until the migration is applied.
      ...(sources.length > 0 ? { sources } : {}),
    })
    .select()
    .single()

  if (error) throw describeDataError(error, 'Could not save that message.')
  return toChatMessage(data as MessageRow)
}

/** Summaries for the dashboard, newest first. */
export async function listLessons(): Promise<LessonSummary[]> {
  if (!supabase) return getLessonSummaries()

  const { data, error } = await getClient()
    .from('lessons')
    .select('*')
    .order('updated_at', { ascending: false })

  if (error) throw describeDataError(error, 'Could not load your lessons.')

  return (data as LessonRow[]).flatMap((lesson) => {
    const steps = parseLessonState(lesson.lesson_state)
    if (!steps) return []

    const totalSteps = steps.length
    const step = clampStep(lesson.current_step, totalSteps)

    return [
      {
        id: lesson.id,
        title: lesson.title,
        subject: lesson.subject,
        mode: lesson.mode,
        progress: Math.round((step / totalSteps) * 100),
        step,
        totalSteps,
        lastOpened: formatRelativeTime(lesson.updated_at),
      },
    ]
  })
}
