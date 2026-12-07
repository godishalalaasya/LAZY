import { createUserClient } from '../_shared/auth.ts'
import {
  errorResponse,
  handleOptions,
  HttpError,
  jsonResponse,
} from '../_shared/http.ts'
import { generateJson } from '../_shared/llm.ts'
import { teachingAgentPrompts } from '../_shared/prompts.ts'
import {
  sendMessageRequestSchema,
  storedLessonStateSchema,
  tutorReplySchema,
} from '../_shared/schemas.ts'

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

/**
 * POST /functions/v1/send-message
 *
 * Body: { lessonId, message }
 * Returns: { reply }
 *
 * The function reads the lesson and the last few messages with the student's
 * own access token, so RLS guarantees they can only teach from their own
 * lesson. That conversation history is sent to Gemini as context.
 */
Deno.serve(async (req) => {
  const preflight = handleOptions(req)
  if (preflight) return preflight

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405)
  }

  try {
    const { client } = await createUserClient(req)

    const body = await req.json().catch(() => null)
    const input = sendMessageRequestSchema.safeParse(body)

    if (!input.success) {
      throw new HttpError(400, 'That message could not be read. Please try again.')
    }

    const { data: lessonData, error: lessonError } = await client
      .from('lessons')
      .select(
        'id, title, subject, topic, mode, difficulty, current_step, lesson_state',
      )
      .eq('id', input.data.lessonId)
      .maybeSingle()

    if (lessonError) {
      console.error('Could not load lesson:', lessonError.message)
      throw new HttpError(500, 'Could not load this lesson. Please try again.')
    }

    // RLS hides other students' lessons, so this is also the ownership check.
    if (!lessonData) {
      throw new HttpError(404, 'That lesson was not found in your account.')
    }

    const lesson = lessonData as LessonRow
    const state = storedLessonStateSchema.safeParse(lesson.lesson_state)

    if (!state.success) {
      throw new HttpError(422, 'This lesson has no whiteboard steps yet.')
    }

    const steps = state.data.steps
    const currentStep = Math.min(Math.max(lesson.current_step, 1), steps.length)
    const step = steps[currentStep - 1] ?? null

    // Newest 12 messages, then reversed into reading order.
    const { data: messageData, error: messageError } = await client
      .from('messages')
      .select('role, content')
      .eq('lesson_id', input.data.lessonId)
      .order('created_at', { ascending: false })
      .limit(12)

    if (messageError) {
      console.error('Could not load messages:', messageError.message)
      throw new HttpError(500, 'Could not load the lesson chat. Please try again.')
    }

    const recent = ((messageData ?? []) as MessageRow[]).reverse()
    const latest = recent[recent.length - 1]

    // The frontend saves the student's message before calling us. Avoid sending
    // it twice when it is already the last row.
    const history =
      latest?.role === 'student' && latest.content === input.data.message
        ? recent.slice(0, -1)
        : recent

    const { system, user } = teachingAgentPrompts({
      lesson: {
        title: lesson.title,
        subject: lesson.subject,
        topic: lesson.topic,
        mode: lesson.mode,
        difficulty: lesson.difficulty,
        currentStep,
        totalSteps: steps.length,
      },
      step: step
        ? {
            title: step.title,
            explanation: step.explanation,
            checkpointQuestion: step.checkpointQuestion,
          }
        : null,
      history,
      message: input.data.message,
    })

    const reply = await generateJson({
      system,
      user,
      schema: tutorReplySchema,
      temperature: 0.6,
      maxOutputTokens: 1024,
    })

    return jsonResponse(reply)
  } catch (error) {
    return errorResponse(error)
  }
})
