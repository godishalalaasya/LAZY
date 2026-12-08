import { CircleHelp } from 'lucide-react'

/**
 * Shown when an element type is not supported by this version of the app.
 *
 * This is intentional forward compatibility: a lesson made by a newer version
 * (or edited by hand in the database) can still open, and the student sees a
 * clear note instead of a blank board or a crashed page.
 */
export default function WhiteboardUnsupported({
  originalType,
}: {
  originalType: string
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 px-4 py-3.5">
      <CircleHelp size={18} className="mt-0.5 shrink-0 text-slate-400" />
      <div>
        <p className="text-xs font-semibold text-slate-600">
          This whiteboard item cannot be shown yet
        </p>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
          It uses an element type called{' '}
          <code className="rounded bg-white px-1 py-0.5 font-mono text-[11px] text-slate-700">
            {originalType}
          </code>
          . The rest of the step still works normally.
        </p>
      </div>
    </div>
  )
}
