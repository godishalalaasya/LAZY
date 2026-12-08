import { createUserClient } from '../_shared/auth.ts'
import {
  errorResponse,
  handleOptions,
  HttpError,
  jsonResponse,
} from '../_shared/http.ts'
import { retrieveDocumentOverview } from '../_shared/documents.ts'
import { generateJson } from '../_shared/llm.ts'
import { examQuizPrompts } from '../_shared/prompts.ts'
import {
  quizGenerationRequestSchema,
  quizPlanSchema,
  type StoredQuizTopic,
} from '../_shared/schemas.ts'

/**
 * POST /functions/v1/generate-quiz
 *
 * Body: { documentId?, topic?, subject, difficulty, questionCount }
 * Returns: the saved quiz, its topics, revision plan and questions.
 *
 * Unlike `generate-lesson`, this function saves the quiz itself. That keeps the
 * correct answers server-side: the browser receives the questions to render,
 * and `save-progress` grades a later attempt against the same stored row. This
 * makes it harder to fake a score and means a 20-second Gemini call is never
 * lost between generation and saving.
 */
Deno.serve(async (req) => {
  const preflight = handleOptions(req)
  if (preflight) return preflight

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405)
  }

  try {
    const { client, user } = await createUserClient(req)

    const body = await req.json().catch(() => null)
    const input = quizGenerationRequestSchema.safeParse(body)

    if (!input.success) {
      const firstIssue = input.error.issues[0]?.message
      throw new HttpError(
        400,
        firstIssue ?? 'That quiz request could not be read. Please try again.',
      )
    }

    // Read a spread of pages from the document, not just the pages matching one
    // keyword. Topic extraction needs the whole shape of the syllabus.
    const document = input.data.documentId
      ? await retrieveDocumentOverview(client, input.data.documentId)
      : null

    const { system, user: userPrompt } = examQuizPrompts({
      subject: input.data.subject,
      topic: input.data.topic?.trim() || null,
      difficulty: input.data.difficulty,
      questionCount: input.data.questionCount,
      document,
    })

    const plan = await generateJson({
      system,
      user: userPrompt,
      schema: quizPlanSchema,
      temperature: 0.5,
      maxOutputTokens: 6144,
    })

    // Only cite pages that were actually sent to the model. This stops a model
    // from inventing a page number that the student cannot open.
    const availablePages = new Set(
      document?.passages.map((passage) => passage.pageNumber) ?? [],
    )

    const topics: StoredQuizTopic[] = plan.topics.map((topic) => ({
      name: topic.name.trim(),
      summary: topic.summary.trim(),
      priority: topic.priority,
      sourcePages: document
        ? [...new Set(topic.source_pages ?? [])]
            .filter((page) => availablePages.has(page))
            .sort((left, right) => left - right)
        : [],
    }))

    const topicNameByKey = new Map(
      topics.map((topic) => [topic.name.toLowerCase(), topic.name]),
    )

    // Renumber the questions so IDs are unique and predictable, and make every
    // question point at a topic that exists in the plan.
    const questions = plan.questions
      .slice(0, input.data.questionCount)
      .map((question, index) => {
        const topicKey = question.topic.trim().toLowerCase()
        return {
          id: `q${index + 1}`,
          prompt: question.prompt.trim(),
          options: question.options.map((option) => option.trim()),
          correctIndex: question.correct_index,
          explanation: question.explanation.trim(),
          topic: topicNameByKey.get(topicKey) ?? topics[0]?.name ?? 'Exam focus',
        }
      })

    if (questions.length === 0) {
      throw new HttpError(502, 'The AI did not write any questions. Please try again.')
    }

    const revisionPlan = plan.revision_plan.map((session) => ({
      day: session.day,
      title: session.title.trim(),
      focus: session.focus.trim(),
      tasks: session.tasks.map((task) => task.trim()),
      minutes: session.minutes,
    }))

    const title = plan.title.trim()
    const quizTopic =
      input.data.topic?.trim() || document?.filename || 'Exam preparation'

    const { data: saved, error: saveError } = await client
      .from('quizzes')
      .insert({
        user_id: user.id,
        document_id: input.data.documentId ?? null,
        title,
        subject: input.data.subject,
        topic: quizTopic,
        difficulty: input.data.difficulty,
        source_filename: document?.filename ?? null,
        topics,
        revision_plan: revisionPlan,
        questions,
      })
      .select('id, created_at')
      .single()

    if (saveError) {
      console.error('Could not save the generated quiz:', saveError.message)
      throw new HttpError(
        500,
        'The revision plan was generated but could not be saved. Check that the Phase 9 migration has been applied.',
      )
    }

    const savedRow = saved as { id: string; created_at: string }

    return jsonResponse({
      quizId: savedRow.id,
      title,
      subject: input.data.subject,
      topic: quizTopic,
      difficulty: input.data.difficulty,
      documentId: input.data.documentId ?? null,
      sourceFilename: document?.filename ?? null,
      topics,
      revisionPlan,
      questions,
      createdAt: savedRow.created_at,
    })
  } catch (error) {
    return errorResponse(error)
  }
})
