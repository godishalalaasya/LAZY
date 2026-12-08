import type { DocumentChunk, ExtractedPage } from '../types/document'

/**
 * Turn extracted page text into searchable chunks.
 *
 * Why chunk at all? A 40-page PDF is too large to send to the AI. We store small
 * pieces and only send the few that match the student's question. Each chunk
 * remembers its page number, which is what makes "(page 3)" citations possible.
 *
 * Chunks overlap slightly so an idea that crosses a boundary is not lost. The
 * overlap is small enough that the text stays readable in the document viewer.
 */

/** Largest chunk we send to the database (the table allows 4000). */
export const CHUNK_MAX_CHARS = 900

/** How much text a chunk repeats from the one before it. */
export const CHUNK_OVERLAP_CHARS = 120

/** Do not cut a chunk before this many characters unless the page is tiny. */
const MIN_BREAK_POINT = 260

/** Clean the messy whitespace that PDF.js and OCR often produce. */
export function normalizePageText(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/**
 * Find a natural place to end a chunk.
 *
 * Preference order: paragraph break, line break, sentence end, clause, word.
 * If none is found near the end, the hard limit is used.
 */
function findBreakPoint(text: string, start: number, hardEnd: number): number {
  const window = text.slice(start, hardEnd)
  const minimum = Math.min(MIN_BREAK_POINT, Math.floor(window.length / 2))
  const separators = ['\n\n', '\n', '. ', '? ', '! ', '; ', ', ', ' ']

  for (const separator of separators) {
    const index = window.lastIndexOf(separator)
    if (index >= minimum) return start + index + separator.length
  }

  return hardEnd
}

/** Split all pages into chunks, skipping pages with no readable text. */
export function chunkPages(pages: ExtractedPage[]): DocumentChunk[] {
  const chunks: DocumentChunk[] = []

  for (const page of pages) {
    const text = normalizePageText(page.text)
    if (!text) continue

    let start = 0
    let chunkIndex = 0

    while (start < text.length) {
      const hardEnd = Math.min(start + CHUNK_MAX_CHARS, text.length)
      const end =
        hardEnd === text.length
          ? hardEnd
          : findBreakPoint(text, start, hardEnd)

      const content = text.slice(start, end).trim()

      if (content) {
        chunks.push({
          pageNumber: page.pageNumber,
          chunkIndex,
          content,
        })
        chunkIndex += 1
      }

      // `+ 1` guarantees progress even if the break point landed at `start`.
      if (end >= text.length) break
      start = Math.max(end - CHUNK_OVERLAP_CHARS, start + 1)
    }
  }

  return chunks
}

/**
 * Rebuild readable pages from stored chunks.
 *
 * The chunks overlap, so simply joining them would repeat sentences. This walks
 * each chunk and removes the repeated prefix when it finds one.
 */
export function groupChunksIntoPages(chunks: DocumentChunk[]): ExtractedPage[] {
  const pages = new Map<number, DocumentChunk[]>()

  for (const chunk of chunks) {
    const existing = pages.get(chunk.pageNumber)
    if (existing) existing.push(chunk)
    else pages.set(chunk.pageNumber, [chunk])
  }

  return [...pages.entries()]
    .sort(([left], [right]) => left - right)
    .map(([pageNumber, pageChunks]) => {
      const ordered = [...pageChunks].sort(
        (left, right) => left.chunkIndex - right.chunkIndex,
      )

      let text = ''

      for (const chunk of ordered) {
        if (!text) {
          text = chunk.content
          continue
        }

        const maxOverlap = Math.min(CHUNK_OVERLAP_CHARS, text.length, chunk.content.length)
        let overlap = 0

        for (let size = maxOverlap; size >= 20; size -= 1) {
          if (text.endsWith(chunk.content.slice(0, size))) {
            overlap = size
            break
          }
        }

        text += overlap > 0 ? chunk.content.slice(overlap) : `\n\n${chunk.content}`
      }

      return { pageNumber, text: text.trim() }
    })
    .filter((page) => page.text.length > 0)
}
