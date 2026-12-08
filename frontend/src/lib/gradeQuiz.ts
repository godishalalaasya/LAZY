import type { QuizQuestion, QuizResult, TopicResult } from '../types/exam'

/**
 * Grade a quiz in the browser so results appear instantly.
 *
 * The server grades the same quiz again in `save-progress`; that stored score is
 * the one used for mastery. This local pass is only for the results screen, so
 * the student never waits for a network round-trip to see how they did.
 */
export function gradeQuiz(
  questions: QuizQuestion[],
  answers: Record<string, number>,
): QuizResult {
  const graded = questions.map((question) => {
    const selectedIndex = answers[question.id] ?? null

    return {
      questionId: question.id,
      selectedIndex,
      correct: selectedIndex === question.correctIndex,
      topic: question.topic,
    }
  })

  const score = graded.filter((answer) => answer.correct).length
  const total = graded.length

  return {
    score,
    total,
    percentage: total > 0 ? Math.round((score / total) * 100) : 0,
    answers: graded,
  }
}

/** Group a result by topic for the results screen and mastery summary. */
export function summariseTopics(result: QuizResult): TopicResult[] {
  const totals = new Map<string, { correct: number; total: number }>()

  for (const answer of result.answers) {
    const current = totals.get(answer.topic) ?? { correct: 0, total: 0 }
    current.total += 1
    if (answer.correct) current.correct += 1
    totals.set(answer.topic, current)
  }

  return [...totals.entries()].map(([topic, stats]) => ({
    topic,
    correct: stats.correct,
    total: stats.total,
    percentage: Math.round((stats.correct / stats.total) * 100),
  }))
}
