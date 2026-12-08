import { FileText, Trash2 } from 'lucide-react'
import type { ExtractedPage } from '../types/document'

interface DocumentViewerProps {
  pages: ExtractedPage[]
  /** When false, the viewer is a read-only preview of saved text. */
  editable?: boolean
  onChange?: (pages: ExtractedPage[]) => void
  emptyMessage?: string
}

function wordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0
}

/**
 * The review step for extracted text.
 *
 * OCR is good but never perfect, so the student can correct every page before
 * saving. The same component shows saved text after the document is expanded in
 * the library; `editable={false}` switches it to a read-only preview.
 */
export default function DocumentViewer({
  pages,
  editable = true,
  onChange,
  emptyMessage = 'No readable text on this page yet.',
}: DocumentViewerProps) {
  if (pages.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
        {emptyMessage}
      </div>
    )
  }

  const updatePage = (pageNumber: number, text: string) => {
    onChange?.(
      pages.map((page) => (page.pageNumber === pageNumber ? { ...page, text } : page)),
    )
  }

  const removePage = (pageNumber: number) => {
    onChange?.(pages.filter((page) => page.pageNumber !== pageNumber))
  }

  return (
    <div className="space-y-4">
      {pages.map((page) => (
        <div
          key={page.pageNumber}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
              <FileText size={12} />
              Page {page.pageNumber}
            </span>
            <span className="text-[11px] text-slate-400">
              {wordCount(page.text)} words
            </span>

            {editable && (
              <button
                type="button"
                onClick={() => removePage(page.pageNumber)}
                className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                aria-label={`Remove page ${page.pageNumber}`}
              >
                <Trash2 size={12} />
                Remove
              </button>
            )}
          </div>

          {editable ? (
            <textarea
              value={page.text}
              onChange={(event) => updatePage(page.pageNumber, event.target.value)}
              rows={Math.min(12, Math.max(4, Math.ceil(page.text.length / 90)))}
              placeholder="Type the text for this page here…"
              aria-label={`Text for page ${page.pageNumber}`}
              className="mt-3 max-h-72 min-h-24 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm leading-relaxed text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
          ) : (
            <p className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-50 px-3 py-2.5 text-sm leading-relaxed text-slate-700">
              {page.text || emptyMessage}
            </p>
          )}
        </div>
      ))}
    </div>
  )
}
