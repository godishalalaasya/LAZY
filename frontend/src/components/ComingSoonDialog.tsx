import { ArrowRight, Check, Sparkles, X } from 'lucide-react'
import { useEffect } from 'react'

interface ComingSoonDialogProps {
  open: boolean
  onClose: () => void
}

export default function ComingSoonDialog({ open, onClose }: ComingSoonDialogProps) {
  useEffect(() => {
    if (!open) return

    const previousOverflow = document.body.style.overflow
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="coming-soon-title"
        onClick={(event) => event.stopPropagation()}
        className="animate-fade-up w-full max-w-md rounded-3xl border border-white/60 bg-white p-6 shadow-2xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <Sparkles size={23} />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        <h2
          id="coming-soon-title"
          className="mt-5 font-display text-2xl font-bold text-slate-900"
        >
          The lesson workspace is next
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Phase 1 gives Study.AI its shell: navigation, responsive layouts and the dashboard.
          The guided lesson screen, live whiteboard and lesson creation form are the next
          build.
        </p>

        <div className="mt-5 space-y-2.5 rounded-2xl bg-slate-50 p-4">
          <p className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
              <Check size={12} strokeWidth={3} />
            </span>
            Phase 1 · App shell and dashboard
          </p>
          <p className="flex items-center gap-2.5 text-sm text-slate-500">
            <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-slate-300">
              <ArrowRight size={11} className="text-slate-400" />
            </span>
            Phase 2 · Lesson workspace and mock chat
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          autoFocus
          className="mt-6 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
        >
          Got it
        </button>
      </div>
    </div>
  )
}
