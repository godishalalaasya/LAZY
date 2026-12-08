import type { AiLessonPlan } from '../lib/aiSchemas'
import {
  aiEvaluationSchema,
  aiHintSchema,
  aiLessonSchema,
  aiTutorReplySchema,
  toAnswerEvaluation,
} from '../lib/aiSchemas'
import type {
  AnswerEvaluation,
  CreateLessonInput,
  SourceReference,
} from '../types/lesson'
import { supabase } from './supabase'

/**
 * Calls to the Gemini-backed Edge Functions.
 *
 * Supabase's `functions.invoke` attaches the signed-in student's access token,
 * so the functions can check who is asking and apply Row Level Security.
 * Every response is validated with Zod before the rest of the app sees it.
 */

/** Read a friendly `{ error }` body from a failed function response. */
export async function describeFunctionError(
  error: unknown,
  fallback: string,
): Promise<string> {
  const context = (error as { context?: unknown }).context

  if (context instanceof Response) {
    // The Supabase gateway rejects an expired token before our function runs,
    // so its body has `message` instead of our `error`.
    if (context.status === 401) {
      return 'Your session has expired. Please sign in again.'
    }

    try {
      const body = (await context.json()) as { error?: unknown; message?: unknown }
      const friendly =
        typeof body.error === 'string'
          ? body.error
          : typeof body.message === 'string'
            ? body.message
            : ''

      if (friendly.trim()) return friendly
    } catch {
      // The response was not JSON; use the fallback below.
    }
  }

  const message = error instanceof Error ? error.message : ''
  const lower = message.toLowerCase()

  if (lower.includes('failed to send a request')) {
    return `${fallback} Make sure the Edge Function is deployed and the GEMINI_API_KEY secret is set.`
  }

  return message || fallback
}

export async function generateLessonPlan(
  input: CreateLessonInput,
): Promise<AiLessonPlan> {
  if (!supabase) {
    throw new Error('AI lessons need Supabase. Add your project keys to frontend/.env.')
  }

  const { data, error } = await supabase.functions.invoke('generate-lesson', {
    body: input,
  })

  if (error) {
    throw new Error(
      await describeFunctionError(error, 'The lesson planner could not respond.'),
    )
  }

  const parsed = aiLessonSchema.safeParse(data)
  if (!parsed.success) {
    throw new Error(
      'The AI sent a lesson in an unexpected format. Please try again.',
    )
  }

  return parsed.data
}

export async function generateTutorReply(
  lessonId: string,
  message: string,
  documentId?: string,
): Promise<{ reply: string; sources: SourceReference[] }> {
  if (!supabase) {
    throw new Error('AI replies need Supabase. Add your project keys to frontend/.env.')
  }

  const { data, error } = await supabase.functions.invoke('send-message', {
    body: {
      lessonId,
      message,
      // Optional: when present, the function retrieves the best matching pages
      // from this document and cites them in the reply.
      ...(documentId ? { documentId } : {}),
    },
  })

  if (error) {
    throw new Error(await describeFunctionError(error, 'The tutor could not reply.'))
  }

  const parsed = aiTutorReplySchema.safeParse(data)
  if (!parsed.success) {
    throw new Error('The tutor sent an unexpected reply. Please try again.')
  }

  return {
    reply: parsed.data.reply,
    sources: parsed.data.sources ?? [],
  }
}

/** Ask for one progressive hint for the current checkpoint. */
export async function generateHint(
  lessonId: string,
  stepNumber: number,
): Promise<string> {
  if (!supabase) {
    throw new Error('AI hints need Supabase. Add your project keys to frontend/.env.')
  }

  const { data, error } = await supabase.functions.invoke('generate-hint', {
    body: { lessonId, stepNumber },
  })

  if (error) {
    throw new Error(await describeFunctionError(error, 'The tutor could not give a hint.'))
  }

  const parsed = aiHintSchema.safeParse(data)
  if (!parsed.success) {
    throw new Error('The tutor sent a hint in an unexpected format. Please try again.')
  }

  return parsed.data.hint
}

/** Evaluate a checkpoint answer and return structured feedback. */
export async function evaluateAnswer(
  lessonId: string,
  stepNumber: number,
  answer: string,
): Promise<AnswerEvaluation> {
  if (!supabase) {
    throw new Error('Answer checks need Supabase. Add your project keys to frontend/.env.')
  }

  const { data, error } = await supabase.functions.invoke('evaluate-answer', {
    body: { lessonId, stepNumber, answer },
  })

  if (error) {
    throw new Error(
      await describeFunctionError(error, 'The tutor could not check that answer.'),
    )
  }

  const parsed = aiEvaluationSchema.safeParse(data)
  if (!parsed.success) {
    throw new Error(
      'The tutor sent feedback in an unexpected format. Please try again.',
    )
  }

  return toAnswerEvaluation(parsed.data)
}
