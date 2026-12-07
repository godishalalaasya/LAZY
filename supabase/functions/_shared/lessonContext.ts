import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { HttpError } from './http.ts'
import type { LessonPromptContext } from './prompts.ts'
import { storedLessonStateSchema } from './schemas.ts'

interface LessonRow {
  id: string
  title: string
  subject: string
  topic: string
  mode: string
  difficulty: string
  current_step: number
  lesson_state: unknown
}

interface MessageRow {
  role: string
  content: string
}

export interface LoadLessonContextOptions {
  /** Use a specific step instead of the lesson's saved current step. */
  stepNumber?: number
  /**
   * The student message that triggered this call. If it is already saved as
   * the newest row, it is removed from `history` so it is not sent twice.
   */
  latestStudentMessage?: string
}

/**
 * Load everything a teaching prompt needs, using the student's own token.
 *
 * RLS hides other students' lessons, so a missing row is both "not found" and
 * "not yours". The returned step is normalised to a valid 1-based index, even
 * if the stored data has an out-of-range `current_step`.
 */
export async function loadLessonContext(
  client: SupabaseClient,
  lessonId: string,
  options: LoadLessonContextOptions = {},
): Promise<LessonPromptContext> {
  const { data: lessonData, error: lessonError } = await client
    .from('lessons')
    .select(
      'id, title, subject, topic, mode, difficulty, current_step, lesson_state',
    )
    .eq('id', lessonId)
    .maybeSingle()

  if (lessonError) {
    console.error('Could not load lesson:', lessonError.message)
    throw new HttpError(500, 'Could not load this lesson. Please try again.')
  }

  if (!lessonData) {
    throw new HttpError(404, 'That lesson was not found in your account.')
  }

  const lesson = lessonData as LessonRow
  const state = storedLessonStateSchema.safeParse(lesson.lesson_state)

  if (!state.success) {
    throw new HttpError(422, 'This lesson has no whiteboard steps yet.')
  }

  const steps = state.data.steps

  if (
    options.stepNumber !== undefined &&
    (options.stepNumber < 1 || options.stepNumber > steps.length)
  ) {
    throw new HttpError(400, 'That step is not part of this lesson.')
  }

  const stepNumber = Math.min(
    Math.max(options.stepNumber ?? lesson.current_step, 1),
    steps.length,
  )
  const storedStep = steps[stepNumber - 1]

  if (!storedStep) {
    throw new HttpError(422, 'This lesson has no whiteboard steps yet.')
  }

  const step = {
    ...storedStep,
    // Normalise numbering so the prompt and UI always agree.
    step: stepNumber,
    checkpointQuestion: storedStep.checkpointQuestion?.trim() || null,
  }

  // Newest 12 messages, then reversed into reading order.
  const { data: messageData, error: messageError } = await client
    .from('messages')
    .select('role, content')
    .eq('lesson_id', lessonId)
    .order('created_at', { ascending: false })
    .limit(12)

  if (messageError) {
    console.error('Could not load messages:', messageError.message)
    throw new HttpError(500, 'Could not load the lesson chat. Please try again.')
  }

  const recent = ((messageData ?? []) as MessageRow[]).reverse()
  const latest = recent[recent.length - 1]
  const history =
    options.latestStudentMessage &&
    latest?.role === 'student' &&
    latest.content === options.latestStudentMessage
      ? recent.slice(0, -1)
      : recent

  return {
    lesson: {
      title: lesson.title,
      subject: lesson.subject,
      topic: lesson.topic,
      mode: lesson.mode,
      difficulty: lesson.difficulty,
      currentStep: stepNumber,
      totalSteps: steps.length,
    },
    step,
    history,
  }
}
