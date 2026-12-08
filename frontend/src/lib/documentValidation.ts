import { z } from 'zod'

/**
 * File rules for uploads.
 *
 * Validation happens in the browser before any work starts. That is polite to
 * the student (instant feedback) but not a security boundary — the database
 * still limits chunk sizes and Storage policies still check the folder owner.
 */

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024 // 10 MB
export const MAX_PDF_PAGES = 60

export const DOCUMENT_ACCEPT = '.pdf,image/png,image/jpeg,image/webp'

const PDF_TYPES = new Set(['application/pdf'])
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp'])

/** True for PDFs, including files whose browser MIME type is empty. */
export function isPdfFile(file: File): boolean {
  return PDF_TYPES.has(file.type) || /\.pdf$/i.test(file.name)
}

/** True for the photo formats we can send to Tesseract. */
export function isImageFile(file: File): boolean {
  if (IMAGE_TYPES.has(file.type)) return true
  return /\.(png|jpe?g|webp)$/i.test(file.name)
}

/** Human-readable file size, e.g. "2.4 MB". */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Return a friendly error, or `null` when the file is acceptable.
 * The wording is shown directly in the upload card, so keep it plain.
 */
export function validateDocumentFile(file: File): string | null {
  if (!isPdfFile(file) && !isImageFile(file)) {
    return 'Choose a PDF or a PNG, JPG or WebP photo.'
  }

  if (file.size === 0) {
    return 'That file is empty. Try choosing it again.'
  }

  if (file.size > MAX_DOCUMENT_BYTES) {
    return `That file is ${formatFileSize(file.size)}. The limit is ${formatFileSize(
      MAX_DOCUMENT_BYTES,
    )}.`
  }

  return null
}

/**
 * Shapes stored in demo mode. sessionStorage can contain data from an older
 * version of the app, so read it defensively instead of trusting `JSON.parse`.
 */
export const extractedPageSchema = z.object({
  pageNumber: z.number().int().min(1),
  text: z.string(),
})

export const documentChunkSchema = z.object({
  pageNumber: z.number().int().min(1),
  chunkIndex: z.number().int().min(0),
  content: z.string().min(1),
})

export const documentSummarySchema = z.object({
  id: z.string().min(1),
  filename: z.string().min(1),
  mimeType: z.string(),
  sizeBytes: z.number().min(0),
  pageCount: z.number().int().min(0),
  createdAt: z.string(),
})

export const demoDocumentSchema = z.object({
  summary: documentSummarySchema,
  chunks: z.array(documentChunkSchema),
})

export type DemoDocumentRecord = z.infer<typeof demoDocumentSchema>
