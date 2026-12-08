import { z } from 'zod'
import type { WhiteboardElement } from '../types/lesson'

/**
 * Whiteboard validation helpers.
 *
 * Lesson content comes from Gemini and from the database, so it is always
 * parsed before rendering. The rule for elements is:
 *
 * - a known element with valid data renders normally;
 * - a known element with broken data becomes an `unknown` placeholder;
 * - an element type this version does not know becomes an `unknown` placeholder;
 * - something that is not an object at all (null, a string, a number) is dropped.
 *
 * The rest of the lesson still loads. That is the "fail gracefully" rule: one
 * strange whiteboard item must never hide the whole lesson.
 */

/** The element types this version of the whiteboard can draw. */
export const knownWhiteboardElementSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), content: z.string().min(1) }),
  z.object({ type: z.literal('equation'), content: z.string().min(1) }),
  z.object({ type: z.literal('graph'), data: z.array(z.number()) }),
  z.object({ type: z.literal('diagram'), shape: z.string().min(1) }),
])

export type KnownWhiteboardElement = z.infer<typeof knownWhiteboardElementSchema>

/** Read the `type` label from raw data without trusting the rest of the object. */
function readElementType(value: unknown): string | null {
  if (!value || typeof value !== 'object') return null

  const type = (value as { type?: unknown }).type
  if (typeof type !== 'string') return null

  const trimmed = type.trim()
  return trimmed ? trimmed.slice(0, 40) : null
}

/**
 * Turn an array of raw JSON values into renderable elements.
 * Unknown items stay visible as placeholders, which makes a stale lesson easy
 * to spot without breaking the explanation around it.
 */
export function normalizeWhiteboardElements(
  rawElements: unknown[],
): WhiteboardElement[] {
  return rawElements.flatMap((raw): WhiteboardElement[] => {
    const parsed = knownWhiteboardElementSchema.safeParse(raw)
    if (parsed.success) return [parsed.data]

    const originalType = readElementType(raw)
    return originalType ? [{ type: 'unknown' as const, originalType }] : []
  })
}
