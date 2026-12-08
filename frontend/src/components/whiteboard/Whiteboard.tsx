import { LayoutList } from 'lucide-react'
import type { WhiteboardElement } from '../../types/lesson'
import WhiteboardDiagram from './WhiteboardDiagram'
import WhiteboardEquation from './WhiteboardEquation'
import WhiteboardGraph from './WhiteboardGraph'
import WhiteboardUnsupported from './WhiteboardUnsupported'

/**
 * Renders the validated elements for one lesson step.
 *
 * Each branch is a separate component so the heavy bits (KaTeX, Recharts and
 * the SVG drawings) stay easy to read and easy to test on their own. `unknown`
 * is a real member of the union: the lesson parser turns unsupported element
 * types into that shape, so this switch is exhaustive and safe.
 */

interface WhiteboardProps {
  elements: WhiteboardElement[]
}

function WhiteboardElementView({ element }: { element: WhiteboardElement }) {
  switch (element.type) {
    case 'text':
      return (
        <p className="whitespace-pre-line text-[15px] leading-relaxed text-slate-700">
          {element.content}
        </p>
      )

    case 'equation':
      return <WhiteboardEquation latex={element.content} />

    case 'graph':
      return <WhiteboardGraph data={element.data} />

    case 'diagram':
      return <WhiteboardDiagram shape={element.shape} />

    case 'unknown':
      return <WhiteboardUnsupported originalType={element.originalType} />
  }
}

export default function Whiteboard({ elements }: WhiteboardProps) {
  if (elements.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-white/60 px-4 py-3 text-xs text-slate-500">
        <LayoutList size={15} className="shrink-0 text-slate-400" />
        This step has no whiteboard items.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {elements.map((element, index) => (
        <WhiteboardElementView key={`${element.type}-${index}`} element={element} />
      ))}
    </div>
  )
}
