import { createUserClient } from '../_shared/auth.ts'
import {
  errorResponse,
  handleOptions,
  HttpError,
  jsonResponse,
} from '../_shared/http.ts'
import { loadLessonContext } from '../_shared/lessonContext.ts'
import { generateJson } from '../_shared/llm.ts'
import { answerEvaluationPrompts } from '../_shared/prompts.ts'
import {
  answerEvaluationSchema,
  evaluateAnswerRequestSchema,
} from '../_shared/schemas.ts'

/**
 * POST /functions/v1/evaluate-answer
 *
 * Body: { lessonId, stepNumber?, answer }
 * Returns: { verdict, feedback, hint, follow_up_question, can_advance }
 *
 * The evaluator gives structured feedback on a checkpoint answer. The app uses
 * `can_advance` to show a "Next step" button only when the answer is strong
 * enough, and saves the feedback as a normal tutor message.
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
    const input = evaluateAnswerRequestSchema.safeParse(body)

    if (!input.success) {
      throw new HttpError(400, 'That answer could not be read. Please try again.')
    }

    const context = await loadLessonContext(client, input.data.lessonId, {
      stepNumber: input.data.stepNumber,
    })

    if (!context.step) {
      throw new HttpError(422, 'This lesson has no checkpoint to evaluate.')
    }

    if (!context.step.checkpointQuestion) {
      throw new HttpError(
        422,
        'This step has no checkpoint question. Try an earlier step.',
      )
    }

    const { system, user } = answerEvaluationPrompts({
      ...context,
      answer: input.data.answer,
    })

    const evaluation = await generateJson({
      system,
      user,
      schema: answerEvaluationSchema,
      temperature: 0.3,
      maxOutputTokens: 1024,
    })

    return jsonResponse(evaluation)
  } catch (error) {
    return errorResponse(error)
  }
})
