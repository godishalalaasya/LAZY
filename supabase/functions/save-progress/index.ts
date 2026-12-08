import { createUserClient } from '../_shared/auth.ts'
import {
  errorResponse,
  handleOptions,
  HttpError,
  jsonResponse,
} from '../_shared/http.ts'
import {
  saveProgressRequestSchema,
  storedQuizQuestionSchema,
} from '../_shared/schemas.ts'

/**
 * POST /functions/v1/save-progress
 *
 * Body: { quizId, answers: [{ questionId, selectedIndex }] }
 * Returns: { score, total, percentage, progress: [...] }
 *
 * The client shows results immediately from the quiz it already has, but this
 * function is the source of truth. It loads the saved quiz, grades the answers
 * against the stored correct indexes, writes a `quiz_attempts` row and updates
 * `learning_progress` for every topic in the quiz.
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
    const input = saveProgressRequestSchema.safeParse(body)

    if (!input.success) {
      throw new HttpError(400, 'That quiz result could not be read. Please try again.')
    }

    // RLS hides another student's quiz, so this also checks ownership.
    const { data: quiz, error: quizError } = await client
      .from('quizzes')
      .select('id, title, subject, questions')
      .eq('id', input.data.quizId)
      .maybeSingle()

    if (quizError) {
      console.error('Could not load quiz for grading:', quizError.message)
      throw new HttpError(500, 'Could not load that quiz. Please try again.')
    }

    if (!quiz) {
      throw new HttpError(404, 'That quiz was not found in your account.')
    }

    const quizRow = quiz as {
      id: string
      title: string
      subject: string
      questions: unknown
    }

    const questionsResult = storedQuizQuestionSchema
      .array()
      .min(1)
      .safeParse(quizRow.questions)

    if (!questionsResult.success) {
      console.error('Quiz has malformed questions:', questionsResult.error.issues)
      throw new HttpError(500, 'That quiz has an unexpected format.')
    }

    const questions = questionsResult.data
    const selectedByQuestion = new Map(
      input.data.answers.map((answer) => [
        answer.questionId,
        answer.selectedIndex,
      ]),
    )

    // Grade every question, including unanswered ones, so the score always has
    // the same denominator as the quiz the student saw.
    const graded = questions.map((question) => {
      const selectedIndex = selectedByQuestion.get(question.id) ?? null
      return {
        questionId: question.id,
        topic: question.topic,
        selectedIndex,
        correct: selectedIndex === question.correctIndex,
      }
    })

    const score = graded.filter((answer) => answer.correct).length
    const total = graded.length
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0

    const { error: attemptError } = await client.from('quiz_attempts').insert({
      quiz_id: quizRow.id,
      user_id: user.id,
      answers: graded,
      score,
      total,
    })

    if (attemptError) {
      console.error('Could not save quiz attempt:', attemptError.message)
      throw new HttpError(
        500,
        'Your answers were checked, but the attempt could not be saved. Check that the Phase 9 migration has been applied.',
      )
    }

    // Group by topic so one quiz can move several mastery bars at once.
    const topicStats = new Map<string, { correct: number; total: number }>()
    for (const answer of graded) {
      const stats = topicStats.get(answer.topic) ?? { correct: 0, total: 0 }
      stats.total += 1
      if (answer.correct) stats.correct += 1
      topicStats.set(answer.topic, stats)
    }

    const progressRows = []

    for (const [topic, stats] of topicStats) {
      const { data: existing, error: readError } = await client
        .from('learning_progress')
        .select('mastery_level, attempts, correct')
        .eq('topic', topic)
        .maybeSingle()

      if (readError) {
        console.error('Could not read learning progress:', readError.message)
        throw new HttpError(500, 'Could not update your progress. Please try again.')
      }

      const previous = existing as
        | { mastery_level: number; attempts: number; correct: number }
        | null

      const previousAttempts = Number(previous?.attempts ?? 0)
      const attempts = previousAttempts + 1
      const topicScore = Math.round((stats.correct / stats.total) * 100)

      // A running average keeps an early quiz from pinning mastery forever.
      // One perfect quiz gives 100%; later weaker quizzes pull it down gently.
      const masteryLevel =
        previous && previousAttempts > 0
          ? Math.round(
              (Number(previous.mastery_level) * previousAttempts + topicScore) /
                attempts,
            )
          : topicScore

      const { data: saved, error: upsertError } = await client
        .from('learning_progress')
        .upsert(
          {
            user_id: user.id,
            topic,
            subject: quizRow.subject,
            mastery_level: masteryLevel,
            attempts,
            correct: Number(previous?.correct ?? 0) + stats.correct,
          },
          { onConflict: 'user_id,topic' },
        )
        .select('topic, subject, mastery_level, attempts, correct, updated_at')
        .single()

      if (upsertError) {
        console.error('Could not update learning progress:', upsertError.message)
        throw new HttpError(
          500,
          'Your attempt was saved, but mastery could not be updated. Check that the Phase 9 migration has been applied.',
        )
      }

      const row = saved as {
        topic: string
        subject: string
        mastery_level: number
        attempts: number
        correct: number
        updated_at: string
      }

      progressRows.push({
        topic: row.topic,
        subject: row.subject,
        masteryLevel: Number(row.mastery_level),
        attempts: Number(row.attempts),
        correct: Number(row.correct),
        updatedAt: row.updated_at,
      })
    }

    return jsonResponse({ score, total, percentage, progress: progressRows })
  } catch (error) {
    return errorResponse(error)
  }
})
