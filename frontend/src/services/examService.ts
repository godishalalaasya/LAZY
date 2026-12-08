import { buildDemoQuiz } from '../lib/demoExam'
import {
  getDemoQuiz,
  listDemoAttempts,
  listDemoProgress,
  saveDemoAttempt,
  saveDemoQuiz,
} from '../lib/demoExamStore'
import { listDemoDocuments } from '../lib/demoDocumentStore'
import {
  generatedQuizSchema,
  parseSaveProgressResult,
} from '../lib/examSchemas'
import type { LearningProgressRow } from '../types/database'
import type {
  CreateQuizInput,
  ProgressOverview,
  QuizAnswer,
  QuizAttempt,
  QuizRecord,
  SaveProgressResult,
  TopicProgress,
} from '../types/exam'
import { describeFunctionError } from './aiService'
import { supabase } from './supabase'

/**
 * All Exam Prep data goes through this file.
 *
 * With Supabase, `generate-quiz` creates and saves the quiz on the server and
 * `save-progress` grades the attempt and updates mastery. Without credentials,
 * a small demo quiz and `sessionStorage` keep the screens usable.
 */

function getClient() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add your project URL and anon key to frontend/.env.',
    )
  }
  return supabase
}

function describeDataError(
  error: { message: string } | null,
  fallback: string,
): Error {
  return new Error(error?.message ? `${fallback} (${error.message})` : fallback)
}

function toTopicProgress(row: LearningProgressRow): TopicProgress {
  return {
    topic: row.topic,
    subject: row.subject,
    masteryLevel: Number(row.mastery_level),
    attempts: Number(row.attempts),
    correct: Number(row.correct),
    updatedAt: row.updated_at,
  }
}

interface QuizJoin {
  title: string
  subject: string
  topic: string
}

interface AttemptJoinRow {
  id: string
  quiz_id: string
  score: number
  total: number
  created_at: string
  quizzes: QuizJoin | QuizJoin[] | null
}

function joinedQuiz(value: AttemptJoinRow['quizzes']): QuizJoin | null {
  if (!value) return null
  return Array.isArray(value) ? value[0] ?? null : value
}

function toQuizAttempt(row: AttemptJoinRow): QuizAttempt | null {
  const quiz = joinedQuiz(row.quizzes)
  if (!quiz) return null

  const total = Number(row.total)
  const score = Number(row.score)

  return {
    id: row.id,
    quizId: row.quiz_id,
    quizTitle: quiz.title,
    subject: quiz.subject,
    topic: quiz.topic,
    score,
    total,
    percentage: total > 0 ? Math.round((score / total) * 100) : 0,
    createdAt: row.created_at,
  }
}

/** Ask the AI for topics, a revision plan and a quiz, then save it. */
export async function generateExamQuiz(
  input: CreateQuizInput,
): Promise<QuizRecord> {
  if (!supabase) {
    const document = input.documentId
      ? listDemoDocuments().find((item) => item.id === input.documentId) ?? null
      : null
    const quiz = buildDemoQuiz(input, document)
    saveDemoQuiz(quiz)
    return quiz
  }

  const body = {
    subject: input.subject,
    difficulty: input.difficulty,
    questionCount: input.questionCount,
    ...(input.documentId ? { documentId: input.documentId } : {}),
    ...(input.topic?.trim() ? { topic: input.topic.trim() } : {}),
  }

  const { data, error } = await supabase.functions.invoke('generate-quiz', {
    body,
  })

  if (error) {
    throw new Error(
      await describeFunctionError(error, 'The revision plan could not be generated.'),
    )
  }

  const parsed = generatedQuizSchema.safeParse(data)
  if (!parsed.success) {
    console.error('Unexpected quiz response:', parsed.error.issues)
    throw new Error('The quiz arrived in an unexpected format. Please try again.')
  }

  return parsed.data
}

/** Save a completed attempt and update mastery. */
export async function saveQuizProgress(
  quizId: string,
  answers: QuizAnswer[],
): Promise<SaveProgressResult> {
  if (!supabase) {
    const quiz = getDemoQuiz(quizId)
    if (!quiz) throw new Error('That quiz is no longer available.')

    const answerMap = Object.fromEntries(
      answers.map((answer) => [answer.questionId, answer.selectedIndex]),
    )
    return saveDemoAttempt(quiz, answerMap)
  }

  const { data, error } = await supabase.functions.invoke('save-progress', {
    body: { quizId, answers },
  })

  if (error) {
    throw new Error(
      await describeFunctionError(error, 'Your quiz result could not be saved.'),
    )
  }

  try {
    return parseSaveProgressResult(data)
  } catch {
    throw new Error('Your result was saved in an unexpected format. Please try again.')
  }
}

/** Mastery rows and recent attempts for the progress page and dashboard. */
export async function getProgressOverview(): Promise<ProgressOverview> {
  if (!supabase) {
    return {
      progress: listDemoProgress(),
      attempts: listDemoAttempts(),
    }
  }

  const client = getClient()

  const [progressResult, attemptResult] = await Promise.all([
    client
      .from('learning_progress')
      .select('*')
      .order('mastery_level', { ascending: true }),
    client
      .from('quiz_attempts')
      .select('id, quiz_id, score, total, created_at, quizzes(title, subject, topic)')
      .order('created_at', { ascending: false })
      .limit(20),
  ])

  if (progressResult.error) {
    throw describeDataError(progressResult.error, 'Could not load your progress.')
  }

  if (attemptResult.error) {
    throw describeDataError(attemptResult.error, 'Could not load your quiz history.')
  }

  const progress = (progressResult.data as LearningProgressRow[]).map(toTopicProgress)
  const attempts = (attemptResult.data as AttemptJoinRow[])
    .map(toQuizAttempt)
    .filter((attempt): attempt is QuizAttempt => attempt !== null)

  return { progress, attempts }
}
