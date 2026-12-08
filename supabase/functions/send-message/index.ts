import { createUserClient } from '../_shared/auth.ts'
import { retrieveDocumentContext, toSourceReferences } from '../_shared/documents.ts'
import {
  errorResponse,
  handleOptions,
  HttpError,
  jsonResponse,
} from '../_shared/http.ts'
import { loadLessonContext } from '../_shared/lessonContext.ts'
import { generateJson } from '../_shared/llm.ts'
import { teachingAgentPrompts } from '../_shared/prompts.ts'
import { sendMessageRequestSchema, tutorReplySchema } from '../_shared/schemas.ts'

/**
 * POST /functions/v1/send-message
 *
 * Body: { lessonId, message, documentId? }
 * Returns: { reply, sources }
 *
 * The function reads the lesson and the last few messages with the student's
 * own access token, so RLS guarantees they can only teach from their own
 * lesson. That conversation history is sent to Gemini as context.
 *
 * When `documentId` is present, the best-matching pages are retrieved with
 * PostgreSQL full-text search and added to the prompt. The model cites pages in
 * its reply, and `sources` gives the UI the chips to show underneath.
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

    const context = await loadLessonContext(client, input.data.lessonId, {
      latestStudentMessage: input.data.message,
    })

    // RLS also applies here: the retrieved document must belong to this student.
    const document = input.data.documentId
      ? await retrieveDocumentContext(
          client,
          input.data.documentId,
          input.data.message,
        )
      : null

    const { system, user } = teachingAgentPrompts({
      ...context,
      message: input.data.message,
      document,
    })

    const reply = await generateJson({
      system,
      user,
      schema: tutorReplySchema,
      temperature: 0.6,
      maxOutputTokens: 1024,
    })

    return jsonResponse({
      ...reply,
      sources: document ? toSourceReferences(document) : [],
    })
  } catch (error) {
    return errorResponse(error)
  }
})
