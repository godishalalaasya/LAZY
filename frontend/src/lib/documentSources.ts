import type { DocumentPassage } from '../types/document'
import type { SourceReference } from '../types/lesson'
import { z } from 'zod'

/** A citation as saved in `messages.sources`; validate before rendering. */
export const sourceReferenceSchema = z.object({
  pageNumber: z.number().int().min(1),
  snippet: z.string().max(500),
})

/** Keep only well-formed citations from stored JSON. */
export function parseSourceReferences(value: unknown): SourceReference[] {
  if (!Array.isArray(value)) return []

  return value
    .flatMap((item): SourceReference[] => {
      const parsed = sourceReferenceSchema.safeParse(item)
      return parsed.success ? [parsed.data] : []
    })
    .slice(0, 4)
}

/** Collapse whitespace and shorten an extract for a source chip. */
export function passageSnippet(content: string, maxLength = 180): string {
  const clean = content.replace(/\s+/g, ' ').trim()
  return clean.length <= maxLength ? clean : `${clean.slice(0, maxLength).trimEnd()}…`
}

/**
 * Convert retrieved passages into the small citation list stored with a tutor
 * message. One chip per page is enough; several chunks from page 3 should not
 * produce three identical "Page 3" chips.
 */
export function toSourceReferences(
  passages: DocumentPassage[],
  limit = 4,
): SourceReference[] {
  const seenPages = new Set<number>()
  const sources: SourceReference[] = []

  for (const passage of passages) {
    if (seenPages.has(passage.pageNumber)) continue
    seenPages.add(passage.pageNumber)
    sources.push({
      pageNumber: passage.pageNumber,
      snippet: passageSnippet(passage.content),
    })
    if (sources.length >= limit) break
  }

  return sources
}
