import type {
  DocumentChunk,
  DocumentContext,
  DocumentSummary,
} from '../types/document'
import { demoDocumentSchema, type DemoDocumentRecord } from './documentValidation'

/**
 * Browser-only document store used in demo mode.
 *
 * Real uploads need Supabase Storage and Postgres. Without credentials, the
 * documents page still works: extracted text and chunks live in sessionStorage,
 * so the tutor can answer with page references until the tab closes.
 *
 * Only the searchable text is stored here, not the original file. That keeps
 * demo mode under the small sessionStorage quota (about 5 MB).
 */

const DOCUMENTS_KEY = 'study-ai:documents'
const MAX_DEMO_CHARS = 250_000

function readJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null

  try {
    const raw = window.sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

/** Read every stored document, dropping anything malformed. */
function readRecords(): DemoDocumentRecord[] {
  const raw = readJson<unknown>(DOCUMENTS_KEY)
  if (!Array.isArray(raw)) return []

  return raw.flatMap((value): DemoDocumentRecord[] => {
    const parsed = demoDocumentSchema.safeParse(value)
    return parsed.success ? [parsed.data] : []
  })
}

function writeRecords(records: DemoDocumentRecord[]): boolean {
  if (typeof window === 'undefined') return false

  try {
    window.sessionStorage.setItem(DOCUMENTS_KEY, JSON.stringify(records))
    return true
  } catch {
    return false
  }
}

/** Newest first. */
export function listDemoDocuments(): DocumentSummary[] {
  return readRecords()
    .map((record) => record.summary)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
}

export function saveDemoDocument(
  summary: DocumentSummary,
  chunks: DocumentChunk[],
): DocumentSummary {
  const totalChars = chunks.reduce((total, chunk) => total + chunk.content.length, 0)

  if (totalChars > MAX_DEMO_CHARS) {
    throw new Error(
      'This document is too large for demo mode (over 250,000 characters). Connect Supabase to store it.',
    )
  }

  const records = readRecords().filter((record) => record.summary.id !== summary.id)
  const saved = writeRecords([{ summary, chunks }, ...records])

  if (!saved) {
    throw new Error(
      'The browser could not store this document. Session storage may be full; delete a document and try again.',
    )
  }

  return summary
}

export function deleteDemoDocument(id: string): void {
  writeRecords(readRecords().filter((record) => record.summary.id !== id))
}

export function loadDemoChunks(id: string): DocumentChunk[] | null {
  const record = readRecords().find((item) => item.summary.id === id)
  return record ? record.chunks : null
}

function queryWords(query: string): string[] {
  const stopWords = new Set(
    `the a an and or but if then than that this these those is are was were be been of to in on for with as at by from it its you your we our they their can could should would will what which who how why when where do does did not no yes about into over under after before next last one two`.split(
      /\s+/,
    ),
  )

  return (
    query
      .toLowerCase()
      .match(/[a-z][a-z0-9'-]{2,}/g)
      ?.filter((word) => !stopWords.has(word))
      .slice(0, 12) ?? []
  )
}

/**
 * Tiny keyword search for demo mode.
 *
 * The real app uses PostgreSQL full-text search. This version just counts
 * matching words in each chunk, which is enough to make page references feel
 * real while the UI is being explored.
 */
export function retrieveDemoContext(
  id: string,
  query: string,
  limit = 5,
): DocumentContext | null {
  const record = readRecords().find((item) => item.summary.id === id)
  if (!record) return null

  const words = queryWords(query)

  const scored = record.chunks.map((chunk) => {
    const text = chunk.content.toLowerCase()
    const score = words.reduce((total, word) => {
      return total + text.split(word).length - 1
    }, 0)

    return { chunk, score }
  })

  const matches = scored
    .filter((item) => item.score > 0)
    .sort(
      (left, right) =>
        right.score - left.score ||
        left.chunk.pageNumber - right.chunk.pageNumber ||
        left.chunk.chunkIndex - right.chunk.chunkIndex,
    )

  const selected = (matches.length > 0 ? matches : scored).slice(0, limit)

  return {
    documentId: record.summary.id,
    filename: record.summary.filename,
    passages: selected.map(({ chunk }) => ({
      pageNumber: chunk.pageNumber,
      content: chunk.content,
    })),
  }
}
