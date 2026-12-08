/**
 * OCR for photos and scanned PDF pages.
 *
 * Tesseract.js is deliberately loaded with a dynamic import: it is a large
 * library and most lessons never need it. The first OCR run downloads English
 * language data from the Tesseract CDN (a few megabytes), so it needs a network
 * connection. The UI shows progress while that happens.
 */

export interface OcrProgress {
  /** Tesseract status such as "loading language traineddata". */
  status: string
  /** 0 to 1. */
  progress: number
}

/**
 * Read text from an image, a photo file or a rendered PDF page.
 * Always terminates the worker, even when recognition fails.
 */
export async function ocrImage(
  image: Blob | HTMLCanvasElement,
  onProgress?: (progress: OcrProgress) => void,
): Promise<string> {
  const { createWorker } = await import('tesseract.js')

  // English is the only language shipped for v1. Adding more languages would
  // mean another download and a language picker in Settings.
  const worker = await createWorker('eng', undefined, {
    logger: (message) => {
      if (typeof message.progress !== 'number') return
      onProgress?.({
        status: message.status,
        progress: Math.min(Math.max(message.progress, 0), 1),
      })
    },
  })

  try {
    const { data } = await worker.recognize(image)
    return data.text
  } finally {
    await worker.terminate()
  }
}
