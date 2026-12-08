import { z } from 'zod'
import type {
  AnswerEvaluation,
  LessonStep,
  WhiteboardElement,
} from '../types/lesson'

/**
 * Validation for the JSON returned by the `generate-lesson` and
 * `send-message` Edge Functions.
 *
 * The Edge Functions validate their own output too. This second check is not
 * redundant: it protects the app if the function is changed, cached or served
 * from an older deployment, and it gives us a typed value to save.
 */

export const aiWhiteboardElementSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), content: z.string().min(1) }),
  z.object({ type: z.literal('equation'), content: z.string().min(1) }),
  z.object({ type: z.literal('graph'), data: z.array(z.number()).min(2) }),
  z.object({ type: z.literal('diagram'), shape: z.string().min(1) }),
])

export const aiLessonSchema = z.object({
  title: z.string().trim().min(1).max(200),
  steps: z
    .array(
      z.object({
        step: z.number().int(),
        title: z.string().trim().min(1).max(200),
        explanation: z.string().trim().min(1).max(4000),
        elements: z.array(aiWhiteboardElementSchema).min(1),
        // The AI contract uses snake_case; the app type uses camelCase.
        checkpoint_question: z.string().max(500).nullable().optional(),
      }),
    )
    .min(3)
    .max(8),
})

export const aiTutorReplySchema = z.object({
  reply: z.string().trim().min(1).max(4000),
  // Present when the tutor answered from an attached document. The Edge
  // Function builds these citations; the model only writes the reply text.
  sources: z
    .array(
      z.object({
        pageNumber: z.number().int().min(1),
        snippet: z.string().max(500),
      }),
    )
    .max(4)
    .optional(),
})

export const aiHintSchema = z.object({
  hint: z.string().trim().min(1).max(1200),
})

/** The evaluator returns snake_case, matching the other AI contracts. */
export const aiEvaluationSchema = z.object({
  verdict: z.enum(['correct', 'partial', 'incorrect']),
  feedback: z.string().trim().min(1).max(2000),
  hint: z.string().trim().max(1200).nullable().optional(),
  follow_up_question: z.string().trim().max(500).nullable().optional(),
  can_advance: z.boolean(),
})

export type AiLessonPlan = z.infer<typeof aiLessonSchema>

/** Convert the AI contract into the shape stored in `lessons.lesson_state`. */
export function toLessonSteps(plan: AiLessonPlan): LessonStep[] {
  return plan.steps.map((step, index) => ({
    // Normalise numbering: the AI can repeat or skip step numbers.
    step: index + 1,
    title: step.title,
    explanation: step.explanation,
    elements: step.elements as WhiteboardElement[],
    checkpointQuestion: step.checkpoint_question?.trim() || null,
  }))
}

/** Convert the evaluator's snake_case response into the UI's camelCase type. */
export function toAnswerEvaluation(
  evaluation: z.infer<typeof aiEvaluationSchema>,
): AnswerEvaluation {
  return {
    verdict: evaluation.verdict,
    feedback: evaluation.feedback,
    hint: evaluation.hint?.trim() || null,
    followUpQuestion: evaluation.follow_up_question?.trim() || null,
    canAdvance: evaluation.can_advance,
  }
}
