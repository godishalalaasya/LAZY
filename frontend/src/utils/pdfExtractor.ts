import type { PDFPageProxy } from 'pdfjs-dist'
import { MAX_PDF_PAGES } from '../lib/documentValidation'
import { normalizePageText } from './textChunker'
import type { ExtractedPage } from '../types/document'
import { ocrImage } from './imageOCR'
import type { OcrProgress } from './imageOCR'

/**
 * Read text from a PDF in the browser.
 *
 * Digital PDFs already contain text, so PDF.js can extract it page by page.
 * Scanned PDFs are just images, so a page with almost no text is rendered to a
 * canvas and passed to Tesseract. Doing this in the browser means the file never
 * has to travel to a server just to be read.
 *
 * PDF.js is ~1 MB, so it is imported only when the student picks a file.
 */

export interface PdfProgress {
  page: number
  total: number
  /** `reading` is text extraction; `ocr` means this page was a scan. */
  stage: 'reading' | 'ocr'
}

export interface PdfExtraction {
  pages: ExtractedPage[]
  /** Pages in the original file (before the 60-page cap). */
  pageCount: number
  /** True when only the first `MAX_PDF_PAGES` pages were processed. */
  truncated: boolean
  /** How many pages needed OCR. */
  ocrPages: number
}

function describePdfError(error: unknown): Error {
  const name =
    error && typeof error === 'object' && 'name' in error
      ? String((error as { name?: unknown }).name)
      : ''

  if (name === 'PasswordException') {
    return new Error(
      'That PDF is password-protected. Remove the password, save a copy, and try again.',
    )
  }

  if (name === 'InvalidPDFException') {
    return new Error(
      'That file does not look like a readable PDF. Try opening it in a PDF viewer first.',
    )
  }

  if (error instanceof Error && error.message) return error
  return new Error('Could not read that PDF. Try another file.')
}

/** Render one page and read it with OCR. */
async function readPageWithOcr(
  page: PDFPageProxy,
  onProgress?: (progress: PdfProgress) => void,
  pageNumber = 1,
  total = 1,
): Promise<string> {
  const baseViewport = page.getViewport({ scale: 1 })

  // A scale of 2 gives Tesseract enough pixels. Very large pages are capped so
  // the canvas cannot exhaust memory on a phone.
  const longestSide = Math.max(baseViewport.width, baseViewport.height, 1)
  const scale = Math.min(2, 2200 / longestSide)
  const viewport = page.getViewport({ scale })

  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.floor(viewport.width))
  canvas.height = Math.max(1, Math.floor(viewport.height))

  await page.render({ canvas, viewport }).promise

  onProgress?.({ page: pageNumber, total, stage: 'ocr' })
  const text = await ocrImage(canvas)

  // Release the bitmap early; a PDF can have dozens of pages.
  canvas.width = 0
  canvas.height = 0

  return text
}

/** Extract every page we support, falling back to OCR for scans. */
export async function extractPdf(
  file: File,
  onProgress?: (progress: PdfProgress) => void,
): Promise<PdfExtraction> {
  const pdfjs = await import('pdfjs-dist')
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')

  // Vite turns the worker import into a URL. PDF.js runs it in a Web Worker so
  // parsing never blocks the interface.
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default

  let loadingTask: ReturnType<typeof pdfjs.getDocument> | null = null

  try {
    const data = new Uint8Array(await file.arrayBuffer())
    loadingTask = pdfjs.getDocument({ data })
    const document = await loadingTask.promise

    const pageCount = document.numPages
    const total = Math.min(pageCount, MAX_PDF_PAGES)
    const pages: ExtractedPage[] = []
    let ocrPages = 0

    for (let pageNumber = 1; pageNumber <= total; pageNumber += 1) {
      onProgress?.({ page: pageNumber, total, stage: 'reading' })

      const page = await document.getPage(pageNumber)
      const content = await page.getTextContent()

      let raw = ''
      for (const item of content.items) {
        if (!('str' in item)) continue
        raw += item.str
        raw += item.hasEOL ? '\n' : ' '
      }

      let text = normalizePageText(raw)

      // A scanned page has no text layer. Threshold is deliberately low so a
      // page with only a heading still counts as text.
      if (text.length < 20) {
        text = normalizePageText(
          await readPageWithOcr(page, onProgress, pageNumber, total),
        )
        if (text) ocrPages += 1
      }

      if (text) pages.push({ pageNumber, text })
      page.cleanup()
    }

    return {
      pages,
      pageCount,
      truncated: pageCount > MAX_PDF_PAGES,
      ocrPages,
    }
  } catch (error) {
    throw describePdfError(error)
  } finally {
    // The loading task owns the worker; destroying it releases the PDF along
    // with every page cached in memory.
    if (loadingTask) await loadingTask.destroy()
  }
}

/** OCR a photo, which becomes page 1 of a one-page document. */
export async function extractImage(
  file: File,
  onProgress?: (progress: OcrProgress) => void,
): Promise<ExtractedPage[]> {
  const text = await ocrImage(file, (progress) => {
    onProgress?.({ status: progress.status, progress: progress.progress })
  })

  return [{ pageNumber: 1, text: normalizePageText(text) }]
}
