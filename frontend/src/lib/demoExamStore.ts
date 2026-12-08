import type {
  QuizAttempt,
  QuizRecord,
  SaveProgressResult,
  TopicProgress,
} from '../types/exam'
import { gradeQuiz } from './gradeQuiz'

/**
 * Browser-only exam store used in demo mode.
 *
 * With Supabase, quizzes live in Postgres and `save-progress` updates mastery.
 * Without credentials, this file keeps the same flow clickable by storing
 * quizzes, attempts and progress in `sessionStorage` until the tab closes.
 */

const QUIZZES_KEY = 'study-ai:exam-quizzes'
const ATTEMPTS_KEY = 'study-ai:exam-attempts'
const PROGRESS_KEY = 'study-ai:learning-progress'

function readJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null

  try {
    const raw = window.sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return

  try {
    window.sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
    // A full or blocked storage should never break the quiz.
  }
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function saveDemoQuiz(quiz: QuizRecord): void {
  const quizzes = listDemoQuizzes().filter((item) => item.id !== quiz.id)
  writeJson(QUIZZES_KEY, [quiz, ...quizzes])
}

export function getDemoQuiz(id: string): QuizRecord | null {
  return listDemoQuizzes().find((quiz) => quiz.id === id) ?? null
}

export function listDemoQuizzes(): QuizRecord[] {
  const raw = readJson<unknown>(QUIZZES_KEY)
  if (!Array.isArray(raw)) return []

  return raw.filter((value): value is QuizRecord => {
    if (!value || typeof value !== 'object') return false
    const quiz = value as Partial<QuizRecord>
    return (
      typeof quiz.id === 'string' &&
      typeof quiz.title === 'string' &&
      Array.isArray(quiz.questions) &&
      Array.isArray(quiz.topics) &&
      Array.isArray(quiz.revisionPlan)
    )
  })
}

export function listDemoAttempts(): QuizAttempt[] {
  const raw = readJson<unknown>(ATTEMPTS_KEY)
  if (!Array.isArray(raw)) return []

  return raw
    .filter((value): value is QuizAttempt => {
      if (!value || typeof value !== 'object') return false
      const attempt = value as Partial<QuizAttempt>
      return (
        typeof attempt.id === 'string' &&
        typeof attempt.quizId === 'string' &&
        typeof attempt.percentage === 'number'
      )
    })
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
}

export function listDemoProgress(): TopicProgress[] {
  const raw = readJson<unknown>(PROGRESS_KEY)
  if (!Array.isArray(raw)) return []

  return raw
    .filter((value): value is TopicProgress => {
      if (!value || typeof value !== 'object') return false
      const progress = value as Partial<TopicProgress>
      return (
        typeof progress.topic === 'string' &&
        typeof progress.masteryLevel === 'number' &&
        typeof progress.attempts === 'number'
      )
    })
    .sort((left, right) => left.masteryLevel - right.masteryLevel)
}

/** Grade a demo quiz, save the attempt, and move each topic's mastery bar. */
export function saveDemoAttempt(
  quiz: QuizRecord,
  answers: Record<string, number>,
): SaveProgressResult {
  const result = gradeQuiz(quiz.questions, answers)
  const now = new Date().toISOString()

  const attempt: QuizAttempt = {
    id: newId(),
    quizId: quiz.id,
    quizTitle: quiz.title,
    subject: quiz.subject,
    topic: quiz.topic,
    score: result.score,
    total: result.total,
    percentage: result.percentage,
    createdAt: now,
  }

  writeJson(ATTEMPTS_KEY, [attempt, ...listDemoAttempts()])

  const topicStats = new Map<string, { correct: number; total: number }>()
  for (const answer of result.answers) {
    const current = topicStats.get(answer.topic) ?? { correct: 0, total: 0 }
    current.total += 1
    if (answer.correct) current.correct += 1
    topicStats.set(answer.topic, current)
  }

  const progress = listDemoProgress()
  const updated: TopicProgress[] = []

  for (const [topic, stats] of topicStats) {
    const previous = progress.find((item) => item.topic === topic)
    const previousAttempts = previous?.attempts ?? 0
    const attempts = previousAttempts + 1
    const topicScore = Math.round((stats.correct / stats.total) * 100)

    // Match the server's running-average formula in `save-progress`.
    const masteryLevel =
      previous && previousAttempts > 0
        ? Math.round(
            (previous.masteryLevel * previousAttempts + topicScore) / attempts,
          )
        : topicScore

    const row: TopicProgress = {
      topic,
      subject: quiz.subject,
      masteryLevel,
      attempts,
      correct: (previous?.correct ?? 0) + stats.correct,
      updatedAt: now,
    }

    const index = progress.findIndex((item) => item.topic === topic)
    if (index >= 0) progress[index] = row
    else progress.push(row)

    updated.push(row)
  }

  writeJson(
    PROGRESS_KEY,
    progress.sort((left, right) => left.masteryLevel - right.masteryLevel),
  )

  return {
    score: result.score,
    total: result.total,
    percentage: result.percentage,
    progress: updated,
  }
}
