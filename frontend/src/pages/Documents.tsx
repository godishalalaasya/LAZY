import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  FileText,
  Image as ImageIcon,
  LoaderCircle,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import DocumentViewer from '../components/DocumentViewer'
import FileUploader from '../components/FileUploader'
import { useAuth } from '../context/useAuth'
import {
  MAX_PDF_PAGES,
  formatFileSize,
  isPdfFile,
  validateDocumentFile,
} from '../lib/documentValidation'
import { groupChunksIntoPages } from '../utils/textChunker'
import {
  deleteDocument,
  listDocuments,
  loadDocumentChunks,
  saveDocument,
} from '../services/documentService'
import type { DocumentSummary, ExtractedPage } from '../types/document'
import { extractImage, extractPdf } from '../utils/pdfExtractor'

type UploadStage = 'idle' | 'extracting' | 'review' | 'saving'

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

function formatDate(isoDate: string): string {
  const date = new Date(isoDate)
  return Number.isNaN(date.getTime()) ? 'recently' : dateFormatter.format(date)
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

/**
 * Documents page (Phase 7).
 *
 * Upload → extract in the browser → let the student fix the text → save chunks.
 * The tutor can then answer from those chunks and cite page numbers.
 */
export default function Documents() {
  const { isDemo } = useAuth()

  // The library. `null` means "still loading", so an empty library is distinct.
  const [documents, setDocuments] = useState<DocumentSummary[] | null>(null)
  const [listError, setListError] = useState<string | null>(null)

  // Upload and review state.
  const [file, setFile] = useState<File | null>(null)
  const [pages, setPages] = useState<ExtractedPage[]>([])
  const [stage, setStage] = useState<UploadStage>('idle')
  const [progress, setProgress] = useState('')
  const [extractionNote, setExtractionNote] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Saved-text preview.
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [savedPages, setSavedPages] = useState<ExtractedPage[]>([])
  const [viewLoading, setViewLoading] = useState(false)
  const [viewError, setViewError] = useState<string | null>(null)

  // Deleting uses a tiny inline confirmation instead of window.confirm().
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Ignore a late extraction or preview if the student changed their mind.
  const extractionRef = useRef(0)
  const viewRef = useRef(0)

  useEffect(() => {
    let active = true

    listDocuments()
      .then((next) => {
        if (active) setDocuments(next)
      })
      .catch((error) => {
        console.error('Could not load documents:', error)
        if (active) {
          setListError(errorMessage(error, 'Could not load your documents.'))
          setDocuments([])
        }
      })

    return () => {
      active = false
    }
  }, [])

  const resetUpload = () => {
    extractionRef.current += 1
    setFile(null)
    setPages([])
    setStage('idle')
    setProgress('')
    setExtractionNote(null)
    setUploadError(null)
  }

  const handleFile = async (selected: File) => {
    const problem = validateDocumentFile(selected)

    if (problem) {
      setUploadError(problem)
      return
    }

    const extractionId = extractionRef.current + 1
    extractionRef.current = extractionId

    setFile(selected)
    setPages([])
    setStage('extracting')
    setProgress('Opening the file…')
    setExtractionNote(null)
    setUploadError(null)
    setNotice(null)

    try {
      if (isPdfFile(selected)) {
        const result = await extractPdf(selected, (update) => {
          if (extractionRef.current !== extractionId) return
          setProgress(
            update.stage === 'ocr'
              ? `Page ${update.page} of ${update.total} looks like a scan — reading it with OCR…`
              : `Reading page ${update.page} of ${update.total}…`,
          )
        })

        if (extractionRef.current !== extractionId) return

        setPages(result.pages)

        if (result.truncated) {
          setExtractionNote(
            `This PDF has ${result.pageCount} pages. Only the first ${MAX_PDF_PAGES} were read.`,
          )
        }

        if (result.ocrPages > 0) {
          setExtractionNote((current) =>
            current
              ? `${current} ${result.ocrPages} scanned page${result.ocrPages === 1 ? ' was' : 's were'} read with OCR.`
              : `${result.ocrPages} scanned page${result.ocrPages === 1 ? ' was' : 's were'} read with OCR. Check the text carefully.`,
          )
        }

        if (result.pages.length === 0) {
          setUploadError(
            'No readable text was found. You can type the important pages below, or try a clearer scan.',
          )
        }
      } else {
        const extracted = await extractImage(selected, (update) => {
          if (extractionRef.current !== extractionId) return
          setProgress(`Reading the photo with OCR… ${Math.round(update.progress * 100)}%`)
        })

        if (extractionRef.current !== extractionId) return

        setPages(extracted)
        if (!extracted[0]?.text) {
          setUploadError(
            'OCR could not read this photo. Try a sharper, well-lit picture, or type the text below.',
          )
        }
      }

      if (extractionRef.current === extractionId) {
        setStage('review')
        setProgress('')
      }
    } catch (error) {
      if (extractionRef.current !== extractionId) return
      console.error('Could not extract the document:', error)
      setStage('idle')
      setFile(null)
      setProgress('')
      setUploadError(errorMessage(error, 'Could not read that file. Try another one.'))
    }
  }

  const handleSave = async () => {
    if (!file || stage === 'saving') return

    if (!pages.some((page) => page.text.trim())) {
      setUploadError('Add some text on at least one page before saving.')
      return
    }

    setStage('saving')
    setUploadError(null)

    try {
      const saved = await saveDocument({ file, pages })

      setDocuments((current) => [saved, ...(current ?? [])])
      setNotice(
        `“${saved.filename}” is ready. Pick it in the tutor chat to get answers with page references.`,
      )
      resetUpload()
    } catch (error) {
      console.error('Could not save the document:', error)
      setStage('review')
      setUploadError(errorMessage(error, 'Could not save that document.'))
    }
  }

  const toggleDocument = async (document: DocumentSummary) => {
    if (expandedId === document.id) {
      viewRef.current += 1
      setExpandedId(null)
      setViewLoading(false)
      return
    }

    const viewId = viewRef.current + 1
    viewRef.current = viewId

    setExpandedId(document.id)
    setSavedPages([])
    setViewError(null)
    setViewLoading(true)

    try {
      const chunks = await loadDocumentChunks(document.id)
      if (viewRef.current !== viewId) return
      setSavedPages(groupChunksIntoPages(chunks))
    } catch (error) {
      if (viewRef.current !== viewId) return
      console.error('Could not load the saved text:', error)
      setViewError(errorMessage(error, 'Could not load the saved text.'))
    } finally {
      if (viewRef.current === viewId) setViewLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (deleting) return

    setDeleting(true)
    setListError(null)

    try {
      await deleteDocument(id)
      setDocuments((current) => (current ?? []).filter((document) => document.id !== id))
      if (expandedId === id) setExpandedId(null)
      setDeleteTarget(null)
      setNotice('Document deleted.')
    } catch (error) {
      console.error('Could not delete the document:', error)
      setListError(errorMessage(error, 'Could not delete that document.'))
    } finally {
      setDeleting(false)
    }
  }

  const documentCount = documents?.length ?? 0
  const canSave = pages.some((page) => page.text.trim().length > 0)

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
            <Sparkles size={15} />
            Study material
          </div>
          <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-950">
            Learn from your own notes
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
            Upload a PDF or a photo of a textbook page. We extract the text,
            split it by page, and let the tutor answer from it with page
            references.
          </p>
        </div>

        <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm">
          {documents === null ? 'Loading…' : `${documentCount} document${documentCount === 1 ? '' : 's'}`}
        </span>
      </div>

      {isDemo && (
        <div className="mt-6 flex gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <p>
            <span className="font-semibold">Demo mode:</span> the extracted text
            stays in this browser tab and disappears when you close it. Add
            Supabase credentials to store documents properly.
          </p>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="mt-6 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs leading-relaxed text-emerald-900"
        >
          <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
          <p className="flex-1">{notice}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="shrink-0 rounded-md p-0.5 text-emerald-700 transition hover:bg-emerald-100"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Upload and review */}
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              {stage === 'review' || stage === 'saving'
                ? 'Check the extracted text'
                : 'Add study material'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {stage === 'review' || stage === 'saving'
                ? 'Fix any OCR mistakes before saving. You can remove pages you do not need.'
                : 'Text extraction happens in your browser. Nothing is sent to the AI until you ask a question.'}
            </p>
          </div>

          {(stage === 'review' || stage === 'saving') && file && (
            <button
              type="button"
              onClick={resetUpload}
              disabled={stage === 'saving'}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Choose another file
            </button>
          )}
        </div>

        {stage === 'idle' && <div className="mt-5"><FileUploader onFileSelected={handleFile} /></div>}

        {stage === 'extracting' && (
          <div className="mt-5 flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-10 text-center">
            <LoaderCircle size={24} className="animate-spin text-emerald-600" />
            <p className="text-sm font-semibold text-slate-800">{progress}</p>
            <p className="max-w-md text-xs leading-relaxed text-slate-500">
              Scanned pages may take a little longer. Keep this tab open while the
              text is being read.
            </p>
          </div>
        )}

        {(stage === 'review' || stage === 'saving') && (
          <div className="mt-5">
            {file && (
              <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                <FileText size={14} className="shrink-0 text-emerald-600" />
                <span className="min-w-0 flex-1 truncate font-medium">{file.name}</span>
                <span className="text-slate-400">{formatFileSize(file.size)}</span>
              </div>
            )}

            {extractionNote && (
              <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                {extractionNote}
              </p>
            )}

            <DocumentViewer
              pages={pages}
              editable={stage !== 'saving'}
              onChange={setPages}
            />

            {pages.length === 0 && (
              <p className="mt-3 text-center text-xs text-slate-500">
                All pages were removed. Choose another file to start again.
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-500">
                {pages.length} page{pages.length === 1 ? '' : 's'} ·{' '}
                {pages.reduce(
                  (total, page) =>
                    total + (page.text.trim() ? page.text.trim().split(/\s+/).length : 0),
                  0,
                )}{' '}
                words
              </p>

              <button
                type="button"
                onClick={handleSave}
                disabled={stage === 'saving' || !canSave}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {stage === 'saving' ? (
                  <>
                    <LoaderCircle size={15} className="animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={15} />
                    Save to library
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {uploadError && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-relaxed text-rose-700"
          >
            {uploadError}
          </p>
        )}
      </section>

      {/* Library */}
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Your library
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              These documents appear in the tutor chat when you ask a question.
            </p>
          </div>
        </div>

        {listError && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-relaxed text-rose-700"
          >
            {listError}
          </p>
        )}

        {documents === null ? (
          <div className="flex items-center gap-2 py-10 text-sm text-slate-500">
            <LoaderCircle size={16} className="animate-spin text-emerald-600" />
            Loading your documents…
          </div>
        ) : documents.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
              <FileText size={20} />
            </span>
            <p className="mt-3 text-sm font-semibold text-slate-900">
              No study material yet
            </p>
            <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
              Add a PDF or a photo above. Once it is saved, you can pick it in
              the tutor chat and ask questions about it.
            </p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {documents.map((document) => {
              const expanded = expandedId === document.id
              const isPdf = document.mimeType === 'application/pdf'
              const FileIcon = isPdf ? FileText : ImageIcon

              return (
                <li key={document.id} className="py-4 first:pt-1 last:pb-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        isPdf
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-sky-100 text-sky-700'
                      }`}
                    >
                      <FileIcon size={18} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {document.filename}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {document.pageCount} page{document.pageCount === 1 ? '' : 's'} ·{' '}
                        {formatFileSize(document.sizeBytes)} · Added{' '}
                        {formatDate(document.createdAt)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void toggleDocument(document)}
                        aria-expanded={expanded}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                      >
                        {expanded ? 'Hide text' : 'View text'}
                        <ChevronDown
                          size={13}
                          className={`transition-transform ${expanded ? 'rotate-180' : ''}`}
                        />
                      </button>

                      {deleteTarget === document.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleDelete(document.id)}
                            disabled={deleting}
                            className="rounded-xl bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
                          >
                            {deleting ? 'Deleting…' : 'Delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(null)}
                            disabled={deleting}
                            className="rounded-xl px-2 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(document.id)}
                          aria-label={`Delete ${document.filename}`}
                          className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>

                  {expanded && (
                    <div className="mt-4 rounded-2xl bg-slate-50 p-3 sm:p-4">
                      {viewLoading ? (
                        <div className="flex items-center gap-2 py-4 text-xs text-slate-500">
                          <LoaderCircle size={14} className="animate-spin text-emerald-600" />
                          Loading the saved text…
                        </div>
                      ) : viewError ? (
                        <p className="text-xs leading-relaxed text-rose-700">{viewError}</p>
                      ) : (
                        <DocumentViewer
                          pages={savedPages}
                          editable={false}
                          emptyMessage="This document has no saved text."
                        />
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
