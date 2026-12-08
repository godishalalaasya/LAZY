import katex from 'katex'
import { AlertCircle } from 'lucide-react'
import { useMemo } from 'react'

/**
 * Display-mode maths rendered by KaTeX.
 *
 * The AI is asked for LaTeX without delimiters, but it sometimes sends `$...$`
 * or `$$...$$` anyway, so those are stripped before rendering. If KaTeX still
 * cannot parse the formula, the raw text is shown in a readable code block
 * instead of an error page. `trust: false` keeps links and raw HTML out of the
 * generated markup.
 */

/** Remove common maths delimiters that sometimes arrive from the model. */
function stripMathDelimiters(value: string): string {
  const trimmed = value.trim()

  if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) {
    return trimmed.slice(2, -2).trim()
  }

  if (trimmed.startsWith('$') && trimmed.endsWith('$') && trimmed.length > 2) {
    return trimmed.slice(1, -1).trim()
  }

  if (trimmed.startsWith('\\[') && trimmed.endsWith('\\]')) {
    return trimmed.slice(2, -2).trim()
  }

  return trimmed
}

export default function WhiteboardEquation({ latex }: { latex: string }) {
  const source = stripMathDelimiters(latex)

  const rendered = useMemo(() => {
    try {
      return katex.renderToString(source, {
        displayMode: true,
        throwOnError: true,
        strict: false,
        trust: false,
        output: 'htmlAndMathml',
      })
    } catch (error) {
      // A broken formula is a local problem, not a lesson failure.
      console.warn('Could not render a whiteboard equation:', error)
      return null
    }
  }, [source])

  return (
    <div className="rounded-2xl border border-slate-200 bg-white/90 px-4 py-5 shadow-sm sm:px-6">
      {rendered ? (
        <div
          className="overflow-x-auto py-1 text-slate-900 [&_.katex-display]:my-0 [&_.katex]:text-[1.05rem] sm:[&_.katex]:text-[1.2rem]"
          // KaTeX escapes its input; `trust: false` disables raw HTML and links.
          dangerouslySetInnerHTML={{ __html: rendered }}
        />
      ) : (
        <div className="flex items-start gap-2.5 text-left">
          <AlertCircle size={17} className="mt-0.5 shrink-0 text-amber-600" />
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wide text-amber-700">
              Equation
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              This formula could not be typeset, so it is shown as text.
            </p>
            <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-sm leading-relaxed text-slate-800">
              {latex}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}
