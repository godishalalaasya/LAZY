import { createUserClient } from '../_shared/auth.ts'
import {
  errorResponse,
  handleOptions,
  HttpError,
  jsonResponse,
} from '../_shared/http.ts'
import { generateJson } from '../_shared/llm.ts'
import { lessonPlannerPrompts } from '../_shared/prompts.ts'
import {
  generateLessonRequestSchema,
  lessonPlanSchema,
} from '../_shared/schemas.ts'

/**
 * POST /functions/v1/generate-lesson
 *
 * Body: { mode, subject, topic, difficulty }
 * Returns: { title, steps: [...] } matching the lesson contract.
 *
 * The function only generates the plan. The frontend saves it to Postgres, so
 * ownership and Row Level Security stay in one predictable place.
 */
Deno.serve(async (req) => {
  const preflight = handleOptions(req)
  if (preflight) return preflight

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405)
  }

  try {
    // Reject anonymous callers before spending Gemini quota.
    await createUserClient(req)

    const body = await req.json().catch(() => null)
    const input = generateLessonRequestSchema.safeParse(body)

    if (!input.success) {
      throw new HttpError(400, 'Check the lesson details and try again.')
    }

    const { system, user } = lessonPlannerPrompts(input.data)

    const plan = await generateJson({
      system,
      user,
      schema: lessonPlanSchema,
      temperature: 0.7,
      maxOutputTokens: 4096,
    })

    return jsonResponse(plan)
  } catch (error) {
    return errorResponse(error)
  }
})
