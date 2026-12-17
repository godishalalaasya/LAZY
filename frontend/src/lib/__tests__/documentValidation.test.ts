import { describe, expect, it } from 'vitest'
import {
  MAX_DOCUMENT_BYTES,
  demoDocumentSchema,
  formatFileSize,
  isImageFile,
  isPdfFile,
  validateDocumentFile,
} from '../documentValidation'

/** Tests for upload validation and stored demo-document schemas (Phase 12). */

describe('file type helpers', () => {
  it('recognises PDFs by MIME type or by extension', () => {
    expect(isPdfFile(new File(['x'], 'notes.pdf', { type: 'application/pdf' }))).toBe(true)
    expect(isPdfFile(new File(['x'], 'notes.PDF', { type: '' }))).toBe(true)
    expect(isPdfFile(new File(['x'], 'notes.txt', { type: 'text/plain' }))).toBe(false)
  })

  it('recognises the supported image formats', () => {
    expect(isImageFile(new File(['x'], 'photo.png', { type: 'image/png' }))).toBe(true)
    expect(isImageFile(new File(['x'], 'photo.jpg', { type: 'image/jpeg' }))).toBe(true)
    expect(isImageFile(new File(['x'], 'photo.webp', { type: 'image/webp' }))).toBe(true)
    expect(isImageFile(new File(['x'], 'photo.gif', { type: 'image/gif' }))).toBe(false)
  })
})

describe('validateDocumentFile', () => {
  it('accepts a normal PDF and a normal photo', () => {
    const pdf = new File(['%PDF-1.4'], 'notes.pdf', { type: 'application/pdf' })
    const photo = new File(['png'], 'page.png', { type: 'image/png' })
    expect(validateDocumentFile(pdf)).toBeNull()
    expect(validateDocumentFile(photo)).toBeNull()
  })

  it('rejects unsupported file types', () => {
    const doc = new File(['hello'], 'essay.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    })
    expect(validateDocumentFile(doc)).toMatch(/PDF or a PNG, JPG or WebP/)
  })

  it('rejects empty files', () => {
    const empty = new File([], 'empty.pdf', { type: 'application/pdf' })
    expect(validateDocumentFile(empty)).toMatch(/empty/)
  })

  it('rejects files larger than the 10 MB limit', () => {
    const huge = new File(['x'], 'huge.pdf', { type: 'application/pdf' })
    // Fake the size without allocating 10 MB in the test.
    Object.defineProperty(huge, 'size', { value: MAX_DOCUMENT_BYTES + 1 })
    expect(validateDocumentFile(huge)).toMatch(/limit is 10\.0 MB/)
  })
})

describe('formatFileSize', () => {
  it('formats small and large sizes in human-readable units', () => {
    expect(formatFileSize(0)).toBe('0 KB')
    expect(formatFileSize(-5)).toBe('0 KB')
    expect(formatFileSize(10)).toBe('1 KB')
    expect(formatFileSize(1536)).toBe('2 KB')
    expect(formatFileSize(2.5 * 1024 * 1024)).toBe('2.5 MB')
  })
})

describe('demoDocumentSchema', () => {
  it('accepts a valid saved demo document', () => {
    const result = demoDocumentSchema.safeParse({
      summary: {
        id: 'doc-1',
        filename: 'fractions.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1024,
        pageCount: 2,
        createdAt: '2026-12-17T10:00:00.000Z',
      },
      chunks: [{ pageNumber: 1, chunkIndex: 0, content: 'A fraction has two parts.' }],
    })
    expect(result.success).toBe(true)
  })

  it('rejects missing chunk text or invalid page numbers', () => {
    const base = {
      summary: {
        id: 'doc-1',
        filename: 'fractions.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1024,
        pageCount: 2,
        createdAt: '2026-12-17T10:00:00.000Z',
      },
    }

    expect(
      demoDocumentSchema.safeParse({
        ...base,
        chunks: [{ pageNumber: 0, chunkIndex: 0, content: 'Text' }],
      }).success,
    ).toBe(false)

    expect(
      demoDocumentSchema.safeParse({
        ...base,
        chunks: [{ pageNumber: 1, chunkIndex: 0, content: '' }],
      }).success,
    ).toBe(false)
  })
})
