import {
  deleteDemoDocument,
  listDemoDocuments,
  loadDemoChunks,
  retrieveDemoContext,
  saveDemoDocument,
} from '../lib/demoDocumentStore'
import { isPdfFile, validateDocumentFile } from '../lib/documentValidation'
import { chunkPages } from '../utils/textChunker'
import type {
  DocumentChunk,
  DocumentContext,
  DocumentSummary,
  SaveDocumentInput,
} from '../types/document'
import type { DocumentChunkRow, DocumentRow } from '../types/database'
import { supabase } from './supabase'

/**
 * All document persistence goes through this file.
 *
 * With Supabase configured, files go into the private `documents` Storage
 * bucket and their text goes into `document_chunks`. Without credentials, the
 * demo store keeps everything in this browser tab.
 *
 * Text extraction itself happens before this file is called, in `utils/`, so
 * the slow part (PDF.js and Tesseract) never blocks a button handler for long.
 */

const CHUNK_BATCH_SIZE = 100

function getClient() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add your project URL and anon key to frontend/.env.',
    )
  }
  return supabase
}

function describeDataError(
  error: { message: string } | null,
  fallback: string,
): Error {
  return new Error(error?.message ? `${fallback} (${error.message})` : fallback)
}

function toSummary(row: DocumentRow): DocumentSummary {
  return {
    id: row.id,
    filename: row.filename,
    mimeType: row.mime_type,
    sizeBytes: Number(row.size_bytes),
    pageCount: row.page_count,
    createdAt: row.created_at,
  }
}

function storageExtension(file: File): string {
  const match = file.name.match(/\.(pdf|png|jpe?g|webp)$/i)
  if (match) return `.${match[1].toLowerCase()}`

  if (isPdfFile(file)) return '.pdf'
  if (file.type === 'image/png') return '.png'
  if (file.type === 'image/webp') return '.webp'
  return '.jpg'
}

function safeFilename(name: string): string {
  const trimmed = name.trim().slice(0, 200)
  return trimmed || 'Study material'
}

/** Metadata for the documents page, newest first. */
export async function listDocuments(): Promise<DocumentSummary[]> {
  if (!supabase) return listDemoDocuments()

  const { data, error } = await getClient()
    .from('documents')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw describeDataError(error, 'Could not load your documents.')

  return (data as DocumentRow[]).map(toSummary)
}

/**
 * Save the reviewed text (and the original file, when Supabase is available).
 *
 * The insert order matters: upload the file, create the document row, then add
 * chunks. If a later step fails, earlier steps are cleaned up so the library
 * never shows a broken entry.
 */
export async function saveDocument(
  input: SaveDocumentInput,
): Promise<DocumentSummary> {
  // The upload card already checks this. Repeating it here keeps the service
  // safe if another screen starts using it later.
  const problem = validateDocumentFile(input.file)
  if (problem) throw new Error(problem)

  const pages = input.pages.filter((page) => page.text.trim().length > 0)
  const chunks = chunkPages(pages)

  if (chunks.length === 0) {
    throw new Error(
      'No readable text was found. Add some text on at least one page before saving.',
    )
  }

  const pageCount = new Set(chunks.map((chunk) => chunk.pageNumber)).size
  const filename = safeFilename(input.file.name)
  const documentId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`

  const summary: DocumentSummary = {
    id: documentId,
    filename,
    mimeType: input.file.type || 'application/octet-stream',
    sizeBytes: input.file.size,
    pageCount,
    createdAt: new Date().toISOString(),
  }

  if (!supabase) {
    return saveDemoDocument(summary, chunks)
  }

  const client = getClient()
  const {
    data: { user },
  } = await client.auth.getUser()

  if (!user) throw new Error('Please sign in before uploading a document.')

  const filePath = `${user.id}/${documentId}${storageExtension(input.file)}`

  const { error: uploadError } = await client.storage
    .from('documents')
    .upload(filePath, input.file, {
      contentType: input.file.type || 'application/octet-stream',
      upsert: false,
    })

  if (uploadError) {
    throw describeDataError(
      uploadError,
      'Could not upload the file. Check the documents storage bucket and its policies.',
    )
  }

  const { data: documentData, error: documentError } = await client
    .from('documents')
    .insert({
      id: documentId,
      user_id: user.id,
      filename,
      file_path: filePath,
      mime_type: summary.mimeType,
      size_bytes: input.file.size,
      page_count: pageCount,
    })
    .select()
    .single()

  if (documentError) {
    // The file was uploaded but the row failed; remove the orphan.
    await client.storage.from('documents').remove([filePath])
    throw describeDataError(
      documentError,
      'The file uploaded, but its document record could not be saved.',
    )
  }

  // Insert in batches so a long PDF does not exceed the request size limit.
  for (let start = 0; start < chunks.length; start += CHUNK_BATCH_SIZE) {
    const batch = chunks.slice(start, start + CHUNK_BATCH_SIZE).map((chunk) => ({
      document_id: documentId,
      page_number: chunk.pageNumber,
      chunk_index: chunk.chunkIndex,
      content: chunk.content,
    }))

    const { error: chunkError } = await client.from('document_chunks').insert(batch)

    if (chunkError) {
      // Deleting the document cascades to any chunks already inserted.
      await client.from('documents').delete().eq('id', documentId)
      await client.storage.from('documents').remove([filePath])
      throw describeDataError(
        chunkError,
        'The file uploaded, but its searchable text could not be saved.',
      )
    }
  }

  return toSummary(documentData as DocumentRow)
}

/** Remove the metadata first (RLS-checked), then the stored file. */
export async function deleteDocument(id: string): Promise<void> {
  if (!supabase) {
    deleteDemoDocument(id)
    return
  }

  const client = getClient()

  const { data, error } = await client
    .from('documents')
    .select('file_path')
    .eq('id', id)
    .maybeSingle()

  if (error) throw describeDataError(error, 'Could not find that document.')

  const { error: deleteError } = await client.from('documents').delete().eq('id', id)

  if (deleteError) throw describeDataError(deleteError, 'Could not delete that document.')

  const filePath = (data as { file_path?: string } | null)?.file_path
  if (filePath) {
    const { error: removeError } = await client.storage
      .from('documents')
      .remove([filePath])

    // The database row is already gone; an orphaned file should not turn a
    // successful delete into a scary error. Log it for the developer.
    if (removeError) console.warn('Could not remove the stored file:', removeError.message)
  }
}

/** Load the searchable text for the read-only document viewer. */
export async function loadDocumentChunks(id: string): Promise<DocumentChunk[]> {
  if (!supabase) return loadDemoChunks(id) ?? []

  const { data, error } = await getClient()
    .from('document_chunks')
    .select('page_number, chunk_index, content')
    .eq('document_id', id)
    .order('page_number', { ascending: true })
    .order('chunk_index', { ascending: true })

  if (error) throw describeDataError(error, 'Could not load the document text.')

  return (data as DocumentChunkRow[]).map((row) => ({
    pageNumber: row.page_number,
    chunkIndex: row.chunk_index,
    content: row.content,
  }))
}

/**
 * Retrieve the passages most relevant to a question.
 *
 * Demo mode only. With Supabase configured, `send-message` does this lookup on
 * the server with the student's token, so the browser never needs the raw
 * chunks of a whole document.
 */
export async function retrieveDocumentContext(
  id: string,
  query: string,
  limit = 5,
): Promise<DocumentContext | null> {
  if (supabase) return null
  return retrieveDemoContext(id, query, limit)
}