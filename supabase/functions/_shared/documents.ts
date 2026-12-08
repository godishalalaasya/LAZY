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
