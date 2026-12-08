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
const rawStoredLessonStepSchema = z.object({
  step: z.number().int().min(1),
  title: z.string(),
  explanation: z.string(),
  // Validate elements one by one below. A single unsupported type should not
  // make the whole lesson unusable for hints or answer checks.
  elements: z.array(z.unknown()).default([]),
  checkpointQuestion: z.string().nullable().optional(),
})

export type StoredWhiteboardElement =
  | z.infer<typeof whiteboardElementSchema>
  | { type: 'unknown'; originalType: string }

/** Keep known elements and replace unknown ones with a safe placeholder. */
function normalizeStoredElements(raw: unknown[]): StoredWhiteboardElement[] {
  return raw.flatMap((value): StoredWhiteboardElement[] => {
    const parsed = whiteboardElementSchema.safeParse(value)
    if (parsed.success) return [parsed.data]

    if (value && typeof value === 'object' && 'type' in value) {
      const type = (value as { type?: unknown }).type
      if (typeof type === 'string' && type.trim()) {
        return [{ type: 'unknown' as const, originalType: type.trim().slice(0, 40) }]
      }
    }

    return []
  })
}

export const storedLessonStepSchema = rawStoredLessonStepSchema.transform(
  (step) => ({
    ...step,
    elements: normalizeStoredElements(step.elements),
  }),
)

export const storedLessonStateSchema = z.object({
  steps: z.array(storedLessonStepSchema).min(1),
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
  // Optional: answer using the student's uploaded document and cite its pages.
  documentId: z.string().uuid().optional(),
})

/** Shared body for the hint function; evaluation adds the student's answer. */
export const lessonStepRequestSchema = z.object({
  lessonId: z.string().uuid(),
  // Optional so the server can fall back to the lesson's saved current step.
  stepNumber: z.number().int().min(1).max(50).optional(),
})

export const evaluateAnswerRequestSchema = lessonStepRequestSchema.extend({
  answer: z.string().trim().min(1).max(4000),
})

export const hintResponseSchema = z.object({
  hint: z.string().min(1).max(1200),
})

/**
 * The evaluator's structured verdict. `can_advance` lets the app show a
 * "Next step" button without guessing whether the answer was good enough.
 */
export const answerEvaluationSchema = z.object({
  verdict: z.enum(['correct', 'partial', 'incorrect']),
  feedback: z.string().min(1).max(2000),
  hint: z.string().max(1200).nullable().optional(),
  follow_up_question: z.string().max(500).nullable().optional(),
  can_advance: z.boolean(),
})

// ----------------------------------------------------------------------------
// Phase 9 — Exam Prep
// ----------------------------------------------------------------------------

/**
 * Request for `generate-quiz`.
 *
 * A student can point at a document, type a focus topic, or both. At least one
 * source is required so the AI never has to invent a whole subject from nothing.
 */
export const quizGenerationRequestSchema = z
  .object({
    documentId: z.string().uuid().optional(),
    topic: z.string().trim().max(200).optional(),
    subject: z.string().trim().min(1).max(100),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
    questionCount: z.number().int().min(3).max(10),
  })
  .refine((input) => Boolean(input.documentId || input.topic?.trim()), {
    message: 'Choose a document or enter a topic.',
    path: ['topic'],
  })

/** The AI's exam-prep plan. Snake_case matches the other AI contracts. */
const aiQuizTopicSchema = z.object({
  name: z.string().min(1).max(120),
  summary: z.string().min(1).max(500),
  priority: z.enum(['high', 'medium', 'low']),
  source_pages: z.array(z.number().int().min(1)).max(8).optional(),
})

const aiRevisionSessionSchema = z.object({
  day: z.number().int().min(1).max(14),
  title: z.string().min(1).max(120),
  focus: z.string().min(1).max(300),
  tasks: z.array(z.string().min(1).max(200)).min(1).max(5),
  minutes: z.number().int().min(10).max(120),
})

const aiQuizQuestionSchema = z.object({
  // The server renumbers questions (`q1`, `q2`, …) so a missing id is fine.
  id: z.string().min(1).max(20).optional(),
  prompt: z.string().min(1).max(500),
  options: z.array(z.string().min(1).max(300)).length(4),
  correct_index: z.number().int().min(0).max(3),
  explanation: z.string().min(1).max(1000),
  topic: z.string().min(1).max(120),
})

export const quizPlanSchema = z.object({
  title: z.string().min(1).max(200),
  topics: z.array(aiQuizTopicSchema).min(2).max(6),
  revision_plan: z.array(aiRevisionSessionSchema).min(2).max(6),
  questions: z.array(aiQuizQuestionSchema).min(3).max(10),
})

/** The validated camelCase content stored in `quizzes.questions` and friends. */
export const storedQuizTopicSchema = z.object({
  name: z.string().min(1).max(120),
  summary: z.string().min(1).max(500),
  priority: z.enum(['high', 'medium', 'low']),
  sourcePages: z.array(z.number().int().min(1)).max(8).default([]),
})

export const storedRevisionSessionSchema = z.object({
  day: z.number().int().min(1).max(14),
  title: z.string().min(1).max(120),
  focus: z.string().min(1).max(300),
  tasks: z.array(z.string().min(1).max(200)).min(1).max(5),
  minutes: z.number().int().min(10).max(120),
})

export const storedQuizQuestionSchema = z.object({
  id: z.string().min(1).max(20),
  prompt: z.string().min(1).max(500),
  options: z.array(z.string().min(1).max(300)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(1).max(1000),
  topic: z.string().min(1).max(120),
})

export const storedQuizContentSchema = z.object({
  topics: z.array(storedQuizTopicSchema).min(1).max(8),
  revisionPlan: z.array(storedRevisionSessionSchema).min(1).max(8),
  questions: z.array(storedQuizQuestionSchema).min(1).max(12),
})

/** Request for `save-progress`. The server grades the answers again. */
export const saveProgressRequestSchema = z.object({
  quizId: z.string().uuid(),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1).max(20),
        selectedIndex: z.number().int().min(0).max(3),
      }),
    )
    .min(1)
    .max(12),
})

export type GenerateLessonInput = z.infer<typeof generateLessonRequestSchema>
export type LessonPlan = z.infer<typeof lessonPlanSchema>
export type StoredLessonStep = z.infer<typeof storedLessonStepSchema>
export type StoredLessonState = z.infer<typeof storedLessonStateSchema>
export type TutorReply = z.infer<typeof tutorReplySchema>
export type HintResponse = z.infer<typeof hintResponseSchema>
export type AnswerEvaluation = z.infer<typeof answerEvaluationSchema>
export type QuizGenerationInput = z.infer<typeof quizGenerationRequestSchema>
export type QuizPlan = z.infer<typeof quizPlanSchema>
export type StoredQuizTopic = z.infer<typeof storedQuizTopicSchema>
export type StoredRevisionSession = z.infer<typeof storedRevisionSessionSchema>
export type StoredQuizQuestion = z.infer<typeof storedQuizQuestionSchema>
export type StoredQuizContent = z.infer<typeof storedQuizContentSchema>
