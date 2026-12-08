/**
 * Types for uploaded study material.
 *
 * The original file lives in Supabase Storage. The database keeps the metadata
 * and a searchable copy of the text, split into chunks that remember their page
 * number. That page number is what lets the tutor cite its source.
 */

/** One document in the library, as shown in the documents page. */
export interface DocumentSummary {
  id: string
  filename: string
  mimeType: string
  sizeBytes: number
  /** Number of pages that actually contained readable text. */
  pageCount: number
  createdAt: string
}

/** Text extracted from one page, before the student edits it. */
export interface ExtractedPage {
  /** 1-based page number. Photos have a single page. */
  pageNumber: number
  text: string
}

/** One searchable piece of a page, as stored in `document_chunks`. */
export interface DocumentChunk {
  pageNumber: number
  chunkIndex: number
  content: string
}

/** A page reference shown under a tutor reply. */
export interface DocumentPassage {
  pageNumber: number
  content: string
}

/** The extracts handed to the tutor, plus the file they came from. */
export interface DocumentContext {
  documentId: string
  filename: string
  passages: DocumentPassage[]
}

/** Everything `saveDocument` needs after the student reviews the text. */
export interface SaveDocumentInput {
  file: File
  pages: ExtractedPage[]
}
