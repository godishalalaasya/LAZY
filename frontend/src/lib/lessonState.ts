import { z } from 'zod'
import type { LessonStep } from '../types/lesson'

/**
 * Validation for everything stored in `lessons.lesson_state`.
 *
 * Lesson content can come from the browser today and from Gemini in Phase 4.
 * Parsing it with Zod before rendering means a malformed step can never crash
 * the whiteboard — it is simply treated as an invalid lesson.
 */

export const whiteboardElementSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), content: z.string() }),
  z.object({ type: z.literal('equation'), content: z.string() }),
  z.object({ type: z.literal('graph'), data: z.array(z.number()) }),
  z.object({ type: z.literal('diagram'), shape: z.string() }),
])

export const lessonStepSchema = z.object({
  step: z.number().int().min(1),
  title: z.string(),
  explanation: z.string(),
  elements: z.array(whiteboardElementSchema),
  checkpointQuestion: z.string().nullable(),
})

export const lessonStateSchema = z.object({
  steps: z.array(lessonStepSchema).min(1),
})

/**
 * Return the steps if `lesson_state` is valid, otherwise `null`.
 * `safeParse` never throws, which keeps page rendering predictable.
 */
export function parseLessonState(value: unknown): LessonStep[] | null {
  const result = lessonStateSchema.safeParse(value)
  if (!result.success) return null
  return result.data.steps as LessonStep[]
}

/** Re-exported for convenience when building whiteboard data. */
export type ValidatedWhiteboardElement = z.infer<typeof whiteboardElementSchema>
