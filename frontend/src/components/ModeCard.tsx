import { ArrowUpRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { LearningModeInfo } from '../data/mock'
import type { LearningMode } from '../types/lesson'

interface ModeCardProps {
  mode: LearningModeInfo
}

const accents: Record<
  LearningMode,
  { icon: string; badge: string; hover: string; bar: string }
> = {
  topic: {
    icon: 'bg-emerald-100 text-emerald-700',
    badge: 'bg-emerald-50 text-emerald-700',
    hover: 'hover:border-emerald-300',
    bar: 'from-emerald-500 to-teal-400',
  },
  homework: {
    icon: 'bg-amber-100 text-amber-700',
    badge: 'bg-amber-50 text-amber-700',
    hover: 'hover:border-amber-300',
    bar: 'from-amber-500 to-orange-400',
  },
  exam: {
    icon: 'bg-violet-100 text-violet-700',
    badge: 'bg-violet-50 text-violet-700',
    hover: 'hover:border-violet-300',
    bar: 'from-violet-500 to-fuchsia-400',
  },
}

export default function ModeCard({ mode }: ModeCardProps) {
  const Icon = mode.icon
  const accent = accents[mode.id]

  return (
    <Link
      to={`/lessons/new?mode=${mode.id}`}
      className={`group relative flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-xl ${accent.hover}`}
      aria-label={`Start a lesson in ${mode.name} mode`}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${accent.icon}`}
        >
          <Icon size={24} />
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${accent.badge}`}
        >
          {mode.tagline}
        </span>
      </div>

      <h3 className="mt-5 font-display text-xl font-bold text-slate-900">{mode.name}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{mode.description}</p>

      <ul className="mt-5 space-y-2">
        {mode.bullets.map((bullet) => (
          <li key={bullet} className="flex items-center gap-2 text-sm text-slate-600">
            <Check size={14} className="shrink-0 text-emerald-600" strokeWidth={3} />
            {bullet}
          </li>
        ))}
      </ul>

      <div className="mt-auto flex items-center justify-between pt-6">
        <span className="text-sm font-semibold text-slate-900">Start in this mode</span>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-full transition group-hover:scale-105 ${accent.icon}`}
        >
          <ArrowUpRight size={17} />
        </span>
      </div>

      <span
        className={`absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r ${accent.bar} opacity-0 transition group-hover:opacity-100`}
        aria-hidden="true"
      />
    </Link>
  )
}
