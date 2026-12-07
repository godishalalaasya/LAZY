import { createUserClient } from '../_shared/auth.ts'
import {
  errorResponse,
  handleOptions,
  HttpError,
  jsonResponse,
} from '../_shared/http.ts'
import { loadLessonContext } from '../_shared/lessonContext.ts'
import { generateJson } from '../_shared/llm.ts'
import { hintPrompts } from '../_shared/prompts.ts'
import { hintResponseSchema, lessonStepRequestSchema } from '../_shared/schemas.ts'

/**
 * POST /functions/v1/generate-hint
 *
 * Body: { lessonId, stepNumber? }
 * Returns: { hint }
 *
 * The hint is based on the current step, the checkpoint and the recent chat,
 * so it builds on what the student has already tried. It never reveals the
 * final answer.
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
    const input = lessonStepRequestSchema.safeParse(body)

    if (!input.success) {
      throw new HttpError(400, 'That hint request could not be read. Please try again.')
    }

    const context = await loadLessonContext(client, input.data.lessonId, {
      stepNumber: input.data.stepNumber,
    })

    const { system, user } = hintPrompts(context)

    const hint = await generateJson({
      system,
      user,
      schema: hintResponseSchema,
      temperature: 0.5,
      maxOutputTokens: 512,
    })

    return jsonResponse(hint)
  } catch (error) {
    return errorResponse(error)
  }
})
