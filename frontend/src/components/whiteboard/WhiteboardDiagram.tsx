import { Shapes } from 'lucide-react'
import type { ReactNode } from 'react'
import { detectDiagramKind } from '../../lib/diagramKind'
import type { DiagramKind } from '../../lib/diagramKind'

/**
 * SVG diagrams for the whiteboard.
 *
 * The AI contract only gives a short `shape` description, not coordinates.
 * Instead of executing generated code (never allowed), `detectDiagramKind`
 * maps that description to one of the safe, hand-built drawings below. A clear
 * description like "right triangle with legs a and b" picks the triangle;
 * anything unrecognised gets a friendly note and the original description.
 */

const diagramTitles: Record<Exclude<DiagramKind, 'generic'>, string> = {
  triangle: 'Right triangle',
  circle: 'Unit circle',
  wave: 'Wave',
  'number-line': 'Number line',
  flow: 'Process diagram',
  bars: 'Bar chart',
  molecule: 'Molecular diagram',
  axes: 'Coordinate axes',
}

/* Shared colours and sizes keep the diagrams visually consistent. */
const accent = '#059669'
const accentSoft = '#ecfdf5'
const ink = '#475569'
const faint = '#cbd5e1'

const textStyle = {
  fill: ink,
  fontSize: 14,
  fontFamily: 'inherit',
} as const

const smallTextStyle = {
  fill: '#64748b',
  fontSize: 11,
  fontFamily: 'inherit',
} as const

function RightTriangle() {
  return (
    <>
      <polygon
        points="120,200 120,60 440,200"
        fill={accentSoft}
        stroke={accent}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M 120 180 L 140 180 L 140 200"
        fill="none"
        stroke="#94a3b8"
        strokeWidth="1.5"
      />
      <text x="102" y="136" {...textStyle}>
        a
      </text>
      <text x="276" y="222" {...textStyle}>
        b
      </text>
      <text x="292" y="116" {...textStyle}>
        c
      </text>
      <text x="402" y="192" {...textStyle}>
        θ
      </text>
      <text x="144" y="224" {...smallTextStyle}>
        right angle
      </text>
    </>
  )
}

function UnitCircle() {
  return (
    <>
      <line x1="90" y1="120" x2="470" y2="120" stroke={faint} strokeWidth="1.5" />
      <line x1="280" y1="224" x2="280" y2="20" stroke={faint} strokeWidth="1.5" />
      <circle cx="280" cy="120" r="80" fill={accentSoft} stroke={accent} strokeWidth="2.5" />
      <line x1="280" y1="120" x2="345.5" y2="74.1" stroke={accent} strokeWidth="2" />
      <circle cx="345.5" cy="74.1" r="4" fill={accent} />
      <path d="M 310 120 A 30 30 0 0 0 304.6 102.8" fill="none" stroke={accent} strokeWidth="2" />
      <text x="318" y="114" {...textStyle}>
        θ
      </text>
      <text x="309" y="86" {...textStyle}>
        r
      </text>
      <text x="456" y="140" {...textStyle}>
        x
      </text>
      <text x="296" y="30" {...textStyle}>
        y
      </text>
      <text x="292" y="138" {...smallTextStyle}>
        0
      </text>
      <text x="380" y="114" {...smallTextStyle}>
        (cos θ, sin θ)
      </text>
    </>
  )
}

function CoordinateAxes() {
  return (
    <>
      <line x1="60" y1="180" x2="510" y2="180" stroke="#94a3b8" strokeWidth="1.8" />
      <line x1="280" y1="224" x2="280" y2="20" stroke="#94a3b8" strokeWidth="1.8" />
      <polygon points="510,180 499,175 499,185" fill="#94a3b8" />
      <polygon points="280,20 275,31 285,31" fill="#94a3b8" />
      <path
        d="M 120 54 Q 280 300 440 54"
        fill="none"
        stroke={accent}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <text x="516" y="175" {...textStyle}>
        x
      </text>
      <text x="288" y="28" {...textStyle}>
        y
      </text>
      <text x="258" y="198" {...textStyle}>
        0
      </text>
      <text x="360" y="82" {...smallTextStyle}>
        y = f(x)
      </text>
    </>
  )
}

function SineWave() {
  const points = Array.from({ length: 121 }, (_, index) => {
    const x = 60 + (index / 120) * 440
    const y = 120 - Math.sin((index / 120) * Math.PI * 4) * 65
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')

  return (
    <>
      <line x1="40" y1="120" x2="520" y2="120" stroke={faint} strokeWidth="1.5" strokeDasharray="5 5" />
      <line x1="60" y1="224" x2="500" y2="224" stroke="#94a3b8" strokeWidth="1.8" />
      <polyline
        points={points}
        fill="none"
        stroke={accent}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line x1="60" y1="212" x2="280" y2="212" stroke="#94a3b8" strokeWidth="1.4" />
      <polygon points="280,212 271,208 271,216" fill="#94a3b8" />
      <polygon points="60,212 69,208 69,216" fill="#94a3b8" />
      <text x="132" y="232" {...smallTextStyle}>
        one period
      </text>
      <text x="500" y="128" {...textStyle}>
        x
      </text>
      <text x="212" y="46" {...textStyle}>
        y
      </text>
      <text x="86" y="110" {...smallTextStyle}>
        amplitude
      </text>
    </>
  )
}

function NumberLine() {
  const values = [-2, -1, 0, 1, 2, 3, 4]
  const xFor = (value: number) => 60 + ((value + 2) / 6) * 440

  return (
    <>
      <line x1="60" y1="140" x2="500" y2="140" stroke="#94a3b8" strokeWidth="2" />
      <polygon points="508,140 496,135 496,145" fill="#94a3b8" />
      <line x1={xFor(0)} y1="140" x2={xFor(3)} y2="140" stroke={accent} strokeWidth="6" strokeLinecap="round" />
      <circle cx={xFor(0)} cy="140" r="6" fill={accent} stroke="#ffffff" strokeWidth="2" />
      <circle cx={xFor(3)} cy="140" r="6" fill={accent} stroke="#ffffff" strokeWidth="2" />

      {values.map((value) => (
        <g key={value}>
          <line
            x1={xFor(value)}
            y1="132"
            x2={xFor(value)}
            y2="148"
            stroke="#94a3b8"
            strokeWidth="1.5"
          />
          <text x={xFor(value)} y="170" textAnchor="middle" {...smallTextStyle}>
            {value}
          </text>
        </g>
      ))}

      <text x={xFor(1.5)} y="112" textAnchor="middle" {...smallTextStyle}>
        highlighted interval
      </text>
    </>
  )
}

function FlowDiagram() {
  const boxes = [
    { x: 40, label: 'Step 1' },
    { x: 220, label: 'Step 2' },
    { x: 400, label: 'Step 3' },
  ]

  return (
    <>
      {boxes.map((box) => (
        <g key={box.label}>
          <rect
            x={box.x}
            y="82"
            width="120"
            height="76"
            rx="16"
            fill={accentSoft}
            stroke={accent}
            strokeWidth="2"
          />
          <text
            x={box.x + 60}
            y="126"
            textAnchor="middle"
            {...textStyle}
            fontWeight="600"
          >
            {box.label}
          </text>
        </g>
      ))}

      <line x1="160" y1="120" x2="212" y2="120" stroke={accent} strokeWidth="2" />
      <polygon points="220,120 208,114 208,126" fill={accent} />
      <line x1="340" y1="120" x2="392" y2="120" stroke={accent} strokeWidth="2" />
      <polygon points="400,120 388,114 388,126" fill={accent} />
      <text x="280" y="192" textAnchor="middle" {...smallTextStyle}>
        each arrow shows the next move
      </text>
    </>
  )
}

function BarChart() {
  const bars = [
    { x: 90, height: 70, value: 3 },
    { x: 176, height: 120, value: 6 },
    { x: 262, height: 88, value: 4 },
    { x: 348, height: 150, value: 8 },
    { x: 434, height: 106, value: 5 },
  ]

  return (
    <>
      <line x1="60" y1="200" x2="510" y2="200" stroke="#94a3b8" strokeWidth="1.8" />
      <line x1="60" y1="224" x2="60" y2="30" stroke="#94a3b8" strokeWidth="1.8" />
      <text x="34" y="40" {...smallTextStyle}>
        frequency
      </text>

      {bars.map((bar) => (
        <g key={bar.x}>
          <rect
            x={bar.x}
            y={200 - bar.height}
            width="56"
            height={bar.height}
            rx="8"
            fill={accentSoft}
            stroke={accent}
            strokeWidth="2"
          />
          <text
            x={bar.x + 28}
            y={192 - bar.height}
            textAnchor="middle"
            {...smallTextStyle}
          >
            {bar.value}
          </text>
        </g>
      ))}

      <text x="500" y="220" {...textStyle}>
        x
      </text>
    </>
  )
}

function MoleculeDiagram() {
  return (
    <>
      <line x1="180" y1="130" x2="252" y2="130" stroke="#94a3b8" strokeWidth="3" />
      <line x1="308" y1="130" x2="380" y2="130" stroke="#94a3b8" strokeWidth="3" />
      <line x1="280" y1="102" x2="280" y2="73" stroke="#94a3b8" strokeWidth="3" />
      <circle cx="280" cy="130" r="28" fill={accent} />
      <circle cx="180" cy="130" r="20" fill={accentSoft} stroke={accent} strokeWidth="2" />
      <circle cx="380" cy="130" r="20" fill={accentSoft} stroke={accent} strokeWidth="2" />
      <circle cx="280" cy="55" r="18" fill={accentSoft} stroke={accent} strokeWidth="2" />
      <text x="280" y="136" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700">
        atom
      </text>
      <text x="280" y="206" textAnchor="middle" {...smallTextStyle}>
        a simple molecular structure
      </text>
    </>
  )
}

function GenericDiagram({ shape }: { shape: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-5 py-7 text-center">
      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
        <Shapes size={21} />
      </span>
      <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
        Diagram
      </p>
      <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-slate-700">
        {shape}
      </p>
      <p className="mt-2 text-xs text-slate-400">
        This description does not match a built-in drawing yet.
      </p>
    </div>
  )
}

function DiagramFrame({ shape, title, children }: {
  shape: string
  title: string
  children: ReactNode
}) {
  return (
    <figure className="rounded-2xl border border-slate-200 bg-white/90 p-3 shadow-sm sm:p-4">
      <div className="mb-2 flex items-center justify-between gap-3 px-1 text-[11px] font-semibold text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Shapes size={13} className="text-emerald-600" />
          {title}
        </span>
        <span className="text-[10px] uppercase tracking-wide text-slate-400">
          Diagram
        </span>
      </div>

      <div className="overflow-hidden rounded-xl bg-slate-50/80 p-2">
        <svg
          viewBox="0 0 560 240"
          className="h-auto w-full"
          role="img"
          aria-label={shape}
        >
          {children}
        </svg>
      </div>

      <figcaption className="mt-2 px-1 text-xs leading-relaxed text-slate-600">
        {shape}
      </figcaption>
    </figure>
  )
}

export default function WhiteboardDiagram({ shape }: { shape: string }) {
  const kind = detectDiagramKind(shape)

  if (kind === 'generic') {
    return <GenericDiagram shape={shape} />
  }

  const drawings: Record<Exclude<DiagramKind, 'generic'>, ReactNode> = {
    triangle: <RightTriangle />,
    circle: <UnitCircle />,
    wave: <SineWave />,
    'number-line': <NumberLine />,
    flow: <FlowDiagram />,
    bars: <BarChart />,
    molecule: <MoleculeDiagram />,
    axes: <CoordinateAxes />,
  }

  return (
    <DiagramFrame shape={shape} title={diagramTitles[kind]}>
      {drawings[kind]}
    </DiagramFrame>
  )
}
