import type { Difficulty } from './lesson'

/**
 * Exam Prep types.
 *
 * The server stores the quiz in camelCase JSON (like `lesson_state`), so these
 * types are used for both the AI response and the database rows. The only
 * snake_case in the system is inside the Gemini contract, which the Edge
 * Function converts before saving.
 */

export type QuizTopicPriority = 'high' | 'medium' | 'low'

export interface QuizTopic {
  name: string
  summary: string
  priority: QuizTopicPriority
  /** Pages from the attached document that support this topic. */
  sourcePages: number[]
}

export interface RevisionSession {
  /** 1-based day/session number. */
  day: number
  title: string
  focus: string
  tasks: string[]
  minutes: number
}

export interface QuizQuestion {
  id: string
  prompt: string
  options: string[]
  /** 0-based index into `options`. */
  correctIndex: number
  explanation: string
  topic: string
}

/** The shape returned by `generate-quiz` and used while taking a quiz. */
export interface QuizRecord {
  id: string
  title: string
  subject: string
  topic: string
  difficulty: Difficulty
  documentId: string | null
  sourceFilename: string | null
  topics: QuizTopic[]
  revisionPlan: RevisionSession[]
  questions: QuizQuestion[]
  createdAt: string
}

export interface CreateQuizInput {
  documentId?: string
  topic?: string
  subject: string
  difficulty: Difficulty
  questionCount: number
}

export interface QuizAnswer {
  questionId: string
  selectedIndex: number
}

export interface AnsweredQuestion {
  questionId: string
  selectedIndex: number | null
  correct: boolean
  topic: string
}

export interface QuizResult {
  score: number
  total: number
  percentage: number
  answers: AnsweredQuestion[]
}

export interface TopicResult {
  topic: string
  correct: number
  total: number
  percentage: number
}

export interface TopicProgress {
  topic: string
  subject: string
  masteryLevel: number
  /** Number of quizzes that included this topic. */
  attempts: number
  /** Total correct questions for this topic. */
  correct: number
  updatedAt: string
}

export interface QuizAttempt {
  id: string
  quizId: string
  quizTitle: string
  subject: string
  topic: string
  score: number
  total: number
  percentage: number
  createdAt: string
}

export interface ProgressOverview {
  progress: TopicProgress[]
  attempts: QuizAttempt[]
}

export interface SaveProgressResult {
  score: number
  total: number
  percentage: number
  progress: TopicProgress[]
}
