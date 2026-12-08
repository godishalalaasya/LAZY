import { AlertCircle } from 'lucide-react'
import { useId, useMemo } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

/**
 * A Recharts line/area graph built from the AI's `graph` element.
 *
 * The contract gives a plain list of y-values, e.g. [0, 1, 4, 9]. The x-value is
 * the position in the list. Invalid numbers are removed and very long lists are
 * trimmed so a bad response cannot make the board unusable.
 */

const MAX_POINTS = 40

interface GraphPoint {
  x: number
  y: number
}

function toPoints(data: number[]): GraphPoint[] {
  return data
    .filter((value) => Number.isFinite(value))
    .slice(0, MAX_POINTS)
    .map((value, index) => ({ x: index, y: value }))
}

function formatNumber(value: number): string {
  if (Number.isInteger(value)) return String(value)
  return value.toFixed(2)
}

export default function WhiteboardGraph({ data }: { data: number[] }) {
  const points = useMemo(() => toPoints(data), [data])
  // React's useId contains punctuation that is awkward inside an SVG url(#id).
  const gradientId = `whiteboard-graph-${useId().replace(/[^a-zA-Z0-9]/g, '')}`

  if (points.length < 2) {
    return (
      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
        <AlertCircle size={17} className="mt-0.5 shrink-0 text-amber-600" />
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-amber-800">
            Graph
          </p>
          <p className="mt-1 text-sm leading-relaxed text-amber-950">
            This graph needs at least two values before it can be drawn.
          </p>
        </div>
      </div>
    )
  }

  const values = points.map((point) => point.y)
  const min = Math.min(...values)
  const max = Math.max(...values)

  return (
    <figure className="rounded-2xl border border-slate-200 bg-white/90 p-3 shadow-sm sm:p-4">
      <div className="mb-2 flex items-center justify-between gap-3 px-1 text-[11px] font-semibold text-slate-500">
        <span>Graph</span>
        <span className="tabular-nums">
          min {formatNumber(min)} · max {formatNumber(max)}
        </span>
      </div>

      <div className="h-52 w-full sm:h-60">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={points}
            margin={{ top: 8, right: 14, left: -10, bottom: 0 }}
            accessibilityLayer
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#10b981" stopOpacity={0.03} />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke="#e2e8f0"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="x"
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
            />
            <YAxis
              width={44}
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value: number) => formatNumber(value)}
            />
            <Tooltip
              contentStyle={{
                borderRadius: 12,
                borderColor: '#e2e8f0',
                fontSize: 12,
                boxShadow: '0 6px 18px rgb(15 23 42 / 0.08)',
              }}
              labelFormatter={(label) => `Position ${label}`}
              formatter={(value) => [formatNumber(Number(value)), 'Value']}
            />
            <Area
              type="monotone"
              dataKey="y"
              stroke="#059669"
              strokeWidth={2.5}
              fill={`url(#${gradientId})`}
              dot={{ r: 3.5, fill: '#ffffff', stroke: '#059669', strokeWidth: 2 }}
              activeDot={{ r: 5, fill: '#059669', stroke: '#ffffff', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <figcaption className="sr-only">
        Line graph of {points.length} values, from {formatNumber(min)} to{' '}
        {formatNumber(max)}.
      </figcaption>
    </figure>
  )
}
