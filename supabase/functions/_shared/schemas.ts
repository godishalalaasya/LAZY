import { z } from 'npm:zod@4'

/**
 * Contracts shared by the Edge Functions.
 *
 * `lessonPlanSchema` matches the AI contract in AGENTS.md (snake_case
 * `checkpoint_question`). The frontend validates the same response again
 * before saving it, so a malformed AI answer can never reach the database.
 */

export const whiteboardElementSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), content: z.string().min(1).max(2000) }),
  z.object({ type: z.literal('equation'), content: z.string().min(1).max(1000) }),
  z.object({ type: z.literal('graph'), data: z.array(z.number()).min(2).max(20) }),
  z.object({ type: z.literal('diagram'), shape: z.string().min(1).max(500) }),
])

export const aiLessonStepSchema = z.object({
  step: z.number().int().min(1),
  title: z.string().min(1).max(200),
  explanation: z.string().min(1).max(4000),
  elements: z.array(whiteboardElementSchema).min(1).max(8),
  checkpoint_question: z.string().max(500).nullable().optional(),
})

export const lessonPlanSchema = z.object({
  title: z.string().min(1).max(200),
  steps: z.array(aiLessonStepSchema).min(3).max(8),
})

export const tutorReplySchema = z.object({
  reply: z.string().min(1).max(4000),
})

/** The camelCase shape saved in `lessons.lesson_state`. */
export const storedLessonStateSchema = z.object({
  steps: z
    .array(
      z.object({
        title: z.string(),
        explanation: z.string(),
        checkpointQuestion: z.string().nullable().optional(),
      }),
    )
    .min(1),
})

export const generateLessonRequestSchema = z.object({
  mode: z.enum(['topic', 'homework', 'exam']),
  subject: z.string().trim().min(1).max(100),
  topic: z.string().trim().min(3).max(200),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
})

export const sendMessageRequestSchema = z.object({
  lessonId: z.string().uuid(),
  message: z.string().trim().min(1).max(4000),
})

export type GenerateLessonInput = z.infer<typeof generateLessonRequestSchema>
export type LessonPlan = z.infer<typeof lessonPlanSchema>
export type StoredLessonState = z.infer<typeof storedLessonStateSchema>
export type TutorReply = z.infer<typeof tutorReplySchema>
