import { z } from 'zod'
import type { QuizRecord, SaveProgressResult, TopicProgress } from '../types/exam'

/**
 * Validation for Exam Prep data.
 *
 * The Edge Function validates Gemini's output before saving it. This second
 * check protects the app if a function is stale or returns something unexpected,
 * and gives the UI a typed quiz to render.
 */

export const quizTopicSchema = z.object({
  name: z.string().trim().min(1).max(120),
  summary: z.string().trim().min(1).max(500),
  priority: z.enum(['high', 'medium', 'low']),
  sourcePages: z.array(z.number().int().min(1)).max(8).default([]),
})

export const revisionSessionSchema = z.object({
  day: z.number().int().min(1).max(14),
  title: z.string().trim().min(1).max(120),
  focus: z.string().trim().min(1).max(300),
  tasks: z.array(z.string().trim().min(1).max(200)).min(1).max(5),
  minutes: z.number().int().min(10).max(120),
})

export const quizQuestionSchema = z.object({
  id: z.string().trim().min(1).max(20),
  prompt: z.string().trim().min(1).max(500),
  options: z.array(z.string().trim().min(1).max(300)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().trim().min(1).max(1000),
  topic: z.string().trim().min(1).max(120),
})

/** The response from the `generate-quiz` Edge Function. */
export const generatedQuizSchema = z
  .object({
    quizId: z.string().uuid(),
    title: z.string().trim().min(1).max(200),
    subject: z.string().trim().min(1).max(100),
    topic: z.string().trim().min(1).max(200),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
    documentId: z.string().uuid().nullable(),
    sourceFilename: z.string().nullable(),
    topics: z.array(quizTopicSchema).min(2).max(6),
    revisionPlan: z.array(revisionSessionSchema).min(2).max(6),
    questions: z.array(quizQuestionSchema).min(3).max(10),
    createdAt: z.string(),
  })
  .transform(
    (value): QuizRecord => ({
      id: value.quizId,
      title: value.title,
      subject: value.subject,
      topic: value.topic,
      difficulty: value.difficulty,
      documentId: value.documentId,
      sourceFilename: value.sourceFilename,
      topics: value.topics,
      revisionPlan: value.revisionPlan,
      questions: value.questions,
      createdAt: value.createdAt,
    }),
  )

export const topicProgressSchema = z.object({
  topic: z.string().trim().min(1).max(120),
  subject: z.string().trim().min(1).max(100),
  masteryLevel: z.number().int().min(0).max(100),
  attempts: z.number().int().min(0),
  correct: z.number().int().min(0),
  updatedAt: z.string(),
})

/** The response from `save-progress`. */
export const saveProgressResultSchema = z.object({
  score: z.number().int().min(0),
  total: z.number().int().min(1),
  percentage: z.number().int().min(0).max(100),
  progress: z.array(topicProgressSchema),
})

/** Convert a camelCase progress row returned by the server. */
export function toTopicProgress(value: z.infer<typeof topicProgressSchema>): TopicProgress {
  return {
    topic: value.topic,
    subject: value.subject,
    masteryLevel: value.masteryLevel,
    attempts: value.attempts,
    correct: value.correct,
    updatedAt: value.updatedAt,
  }
}

export function parseSaveProgressResult(value: unknown): SaveProgressResult {
  const parsed = saveProgressResultSchema.parse(value)
  return {
    score: parsed.score,
    total: parsed.total,
    percentage: parsed.percentage,
    progress: parsed.progress.map(toTopicProgress),
  }
}
