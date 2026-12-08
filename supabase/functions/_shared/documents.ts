import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { HttpError } from './http.ts'

/**
 * Document retrieval for the tutor.
 *
 * The browser extracts and stores the text; this file only finds the pages that
 * match the student's question. It runs with the student's own Supabase token,
 * so Row Level Security makes another student's document look non-existent.
 *
 * v1 uses PostgreSQL full-text search (no vector database), exactly as planned.
 */

export interface DocumentPassage {
  pageNumber: number
  content: string
}

export interface DocumentPromptContext {
  documentId: string
  filename: string
  passages: DocumentPassage[]
}

interface ChunkMatchRow {
  page_number: number
  content: string
  rank: number
}

interface ChunkRow {
  page_number: number
  content: string
}

const MAX_PASSAGES = 8
const SNIPPET_LENGTH = 180

function clampLimit(limit: number): number {
  return Math.min(Math.max(Math.trunc(limit), 1), MAX_PASSAGES)
}

/**
 * Find the passages that best match `query`.
 *
 * If the query only contains stop words, full-text search returns nothing.
 * Falling back to the opening pages still gives the tutor useful context
 * instead of making the document appear empty.
 */
export async function retrieveDocumentContext(
  client: SupabaseClient,
  documentId: string,
  query: string,
  limit = 5,
): Promise<DocumentPromptContext> {
  const { data: document, error: documentError } = await client
    .from('documents')
    .select('id, filename')
    .eq('id', documentId)
    .maybeSingle()

  if (documentError) {
    console.error('Could not load document:', documentError.message)
    throw new HttpError(500, 'Could not open that document. Please try again.')
  }

  if (!document) {
    throw new HttpError(404, 'That document was not found in your account.')
  }

  const matchCount = clampLimit(limit)

  const { data: matches, error: matchError } = await client.rpc(
    'match_document_chunks',
    {
      p_document_id: documentId,
      p_query: query,
      p_match_count: matchCount,
    },
  )

  if (matchError) {
    console.error('Document search failed:', matchError.message)
    throw new HttpError(500, 'Could not search that document. Please try again.')
  }

  let rows = ((matches ?? []) as ChunkMatchRow[]).map((row) => ({
    page_number: row.page_number,
    content: row.content,
  }))

  if (rows.length === 0) {
    const { data: opening, error: openingError } = await client
      .from('document_chunks')
      .select('page_number, content')
      .eq('document_id', documentId)
      .order('page_number', { ascending: true })
      .order('chunk_index', { ascending: true })
      .limit(matchCount)

    if (openingError) {
      console.error('Could not read opening chunks:', openingError.message)
      throw new HttpError(500, 'Could not read that document. Please try again.')
    }

    rows = (opening ?? []) as ChunkRow[]
  }

  return {
    documentId,
    filename: (document as { filename: string }).filename,
    passages: rows.map((row) => ({
      pageNumber: row.page_number,
      content: row.content,
    })),
  }
}

/** Pick page numbers spread across the document, including the first and last. */
function samplePageNumbers(pageCount: number, maxPages: number): number[] {
  if (pageCount <= maxPages) {
    return Array.from({ length: pageCount }, (_, index) => index + 1)
  }

  // Avoid dividing by zero when a caller asks for a single page.
  if (maxPages <= 1) return [1]

  const pages = new Set<number>()
  for (let index = 0; index < maxPages; index += 1) {
    pages.add(1 + Math.round((index * (pageCount - 1)) / (maxPages - 1)))
  }

  return [...pages].sort((left, right) => left - right)
}

/**
 * Read a sample of the whole document.
 *
 * Quiz generation needs the big picture (chapters, headings, definitions), not
 * only the pages that match one search query. This picks a few pages spread
 * across the document and keeps up to two chunks from each, which is enough
 * context for topic extraction without sending a whole textbook to Gemini.
 *
 * The query runs with the student's token, so RLS still decides whether the
 * document exists.
 */
export async function retrieveDocumentOverview(
  client: SupabaseClient,
  documentId: string,
  maxPages = 8,
  chunksPerPage = 2,
): Promise<DocumentPromptContext> {
  const { data: document, error: documentError } = await client
    .from('documents')
    .select('id, filename, page_count')
    .eq('id', documentId)
    .maybeSingle()

  if (documentError) {
    console.error('Could not load document:', documentError.message)
    throw new HttpError(500, 'Could not open that document. Please try again.')
  }

  if (!document) {
    throw new HttpError(404, 'That document was not found in your account.')
  }

  const row = document as { filename: string; page_count: number | null }
  const pageCount = Math.max(Math.trunc(Number(row.page_count) || 0), 0)
  const rows: ChunkRow[] = []

  if (pageCount > 0) {
    const pages = samplePageNumbers(pageCount, Math.max(maxPages, 1))
    const { data, error } = await client
      .from('document_chunks')
      .select('page_number, content')
      .eq('document_id', documentId)
      .in('page_number', pages)
      .order('page_number', { ascending: true })
      .order('chunk_index', { ascending: true })

    if (error) {
      console.error('Could not read document overview:', error.message)
      throw new HttpError(500, 'Could not read that document. Please try again.')
    }

    // Keep only a couple of chunks per page so the prompt stays small.
    const perPage = new Map<number, number>()
    for (const chunk of (data ?? []) as ChunkRow[]) {
      const count = perPage.get(chunk.page_number) ?? 0
      if (count >= chunksPerPage) continue
      perPage.set(chunk.page_number, count + 1)
      rows.push(chunk)
    }
  }

  // A document row may have no page count (for example an older upload). Fall
  // back to the opening chunks so quiz generation still has something to read.
  if (rows.length === 0) {
    const { data, error } = await client
      .from('document_chunks')
      .select('page_number, content')
      .eq('document_id', documentId)
      .order('page_number', { ascending: true })
      .order('chunk_index', { ascending: true })
      .limit(Math.max(maxPages * chunksPerPage, 1))

    if (error) {
      console.error('Could not read opening chunks:', error.message)
      throw new HttpError(500, 'Could not read that document. Please try again.')
    }

    rows.push(...((data ?? []) as ChunkRow[]))
  }

  if (rows.length === 0) {
    throw new HttpError(
      422,
      'That document has no readable text yet. Add or re-upload the file first.',
    )
  }

  return {
    documentId,
    filename: row.filename,
    passages: rows.map((chunk) => ({
      pageNumber: chunk.page_number,
      content: chunk.content,
    })),
  }
}

function snippet(content: string, maxLength = SNIPPET_LENGTH): string {
  const clean = content.replace(/\s+/g, ' ').trim()
  return clean.length <= maxLength ? clean : `${clean.slice(0, maxLength).trimEnd()}…`
}

/**
 * Build the small citation list returned to the frontend. One chip per page is
 * enough; several chunks from the same page should not produce duplicates.
 */
export function toSourceReferences(
  context: DocumentPromptContext,
  limit = 4,
): { pageNumber: number; snippet: string }[] {
  const seenPages = new Set<number>()
  const sources: { pageNumber: number; snippet: string }[] = []

  for (const passage of context.passages) {
    if (seenPages.has(passage.pageNumber)) continue
    seenPages.add(passage.pageNumber)
    sources.push({
      pageNumber: passage.pageNumber,
      snippet: snippet(passage.content),
    })
    if (sources.length >= limit) break
  }

  return sources
}
