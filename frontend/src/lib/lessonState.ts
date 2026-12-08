import { z } from 'zod'
import type { LessonStep } from '../types/lesson'
import {
  knownWhiteboardElementSchema,
  normalizeWhiteboardElements,
} from './whiteboardElements'

/**
 * Validation for everything stored in `lessons.lesson_state`.
 *
 * Lesson content can come from old browser data, the database, or Gemini. The
 * step structure must be valid, but individual whiteboard elements are allowed
 * to be unknown: `normalizeWhiteboardElements` turns those into placeholders.
 * That keeps a single unsupported item from hiding the rest of the lesson.
 */

/** Strict schema for the elements this app can draw. */
export const whiteboardElementSchema = knownWhiteboardElementSchema

export const lessonStepSchema = z.object({
  step: z.number().int().min(1),
  title: z.string(),
  explanation: z.string(),
  // Validate the array container here; validate each element separately below.
  elements: z.array(z.unknown()),
  checkpointQuestion: z.string().nullable().optional(),
})

export const lessonStateSchema = z.object({
  steps: z.array(lessonStepSchema).min(1),
})

/**
 * Return the steps if the lesson structure is valid, otherwise `null`.
 * `safeParse` never throws, which keeps page rendering predictable.
 */
export function parseLessonState(value: unknown): LessonStep[] | null {
  const result = lessonStateSchema.safeParse(value)
  if (!result.success) return null

  return result.data.steps.map((step) => ({
    step: step.step,
    title: step.title,
    explanation: step.explanation,
    elements: normalizeWhiteboardElements(step.elements),
    checkpointQuestion: step.checkpointQuestion?.trim() || null,
  }))
}

/** Re-exported for convenience when building whiteboard data. */
export type ValidatedWhiteboardElement = z.infer<typeof whiteboardElementSchema>
