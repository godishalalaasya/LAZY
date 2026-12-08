import { FilePlus2, ImageUp, UploadCloud } from 'lucide-react'
import { useRef, useState } from 'react'
import {
  DOCUMENT_ACCEPT,
  MAX_DOCUMENT_BYTES,
  formatFileSize,
  validateDocumentFile,
} from '../lib/documentValidation'

interface FileUploaderProps {
  disabled?: boolean
  onFileSelected: (file: File) => void
}

/**
 * Drag-and-drop upload card.
 *
 * The browser validates the type and size before the file leaves the page.
 * That gives instant feedback and avoids starting a slow PDF read for a file we
 * would reject anyway.
 */
export default function FileUploader({ disabled = false, onFileSelected }: FileUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const choose = (file: File | undefined) => {
    if (!file) return

    const problem = validateDocumentFile(file)
    if (problem) {
      setError(problem)
      return
    }

    setError(null)
    onFileSelected(file)
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={DOCUMENT_ACCEPT}
        className="sr-only"
        onChange={(event) => {
          choose(event.target.files?.[0])
          // Reset so choosing the same file again still fires `change`.
          event.target.value = ''
        }}
      />

      <div
        onDragOver={(event) => {
          event.preventDefault()
          if (!disabled) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          if (disabled) return
          choose(event.dataTransfer.files?.[0])
        }}
        className={`rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-8 ${
          dragging
            ? 'border-emerald-400 bg-emerald-50'
            : 'border-slate-200 bg-slate-50/70 hover:border-emerald-300'
        }`}
      >
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm ring-1 ring-slate-200">
          <UploadCloud size={22} />
        </span>
        <p className="mt-4 text-sm font-semibold text-slate-900">
          Drop a PDF or textbook photo here
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          We read the text in your browser, then save it so the tutor can answer
          with page references.
        </p>

        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          <FilePlus2 size={15} />
          Choose a file
        </button>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <ImageUp size={11} />
            PDF, PNG, JPG or WebP
          </span>
          <span>Up to {formatFileSize(MAX_DOCUMENT_BYTES)}</span>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {error}
        </p>
      )}
    </div>
  )
}
