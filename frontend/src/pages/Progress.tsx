import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  GraduationCap,
  LoaderCircle,
  RefreshCw,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { formatRelativeTime } from '../lib/formatDate'
import { getProgressOverview } from '../services/examService'
import type { ProgressOverview, TopicProgress } from '../types/exam'

type LoadStatus = 'loading' | 'ready' | 'error'

function masteryTone(level: number): {
  label: string
  badge: string
  bar: string
} {
  if (level >= 75) {
    return {
      label: 'Strong',
      badge: 'bg-emerald-100 text-emerald-800',
      bar: 'from-emerald-500 to-teal-400',
    }
  }

  if (level >= 50) {
    return {
      label: 'Getting there',
      badge: 'bg-amber-100 text-amber-800',
      bar: 'from-amber-500 to-orange-400',
    }
  }

  return {
    label: 'Needs work',
    badge: 'bg-rose-100 text-rose-800',
    bar: 'from-rose-500 to-pink-400',
  }
}

function strongestTopic(progress: TopicProgress[]): TopicProgress | null {
  return progress.reduce<TopicProgress | null>(
    (best, item) => (best === null || item.masteryLevel > best.masteryLevel ? item : best),
    null,
  )
}

/** Mastery bars and recent quiz attempts, built from `learning_progress`. */
export default function Progress() {
  const { isDemo } = useAuth()

  const [overview, setOverview] = useState<ProgressOverview | null>(null)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    getProgressOverview()
      .then((next) => {
        if (!active) return
        setOverview(next)
        setStatus('ready')
      })
      .catch((loadError) => {
        if (!active) return
        console.error('Could not load progress:', loadError)
        setError(
          loadError instanceof Error ? loadError.message : 'Could not load your progress.',
        )
        setStatus('error')
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  const progress = overview?.progress ?? []
  const attempts = overview?.attempts ?? []
  const average =
    attempts.length > 0
      ? Math.round(
          attempts.reduce((total, attempt) => total + attempt.percentage, 0) /
            attempts.length,
        )
      : null
  const best = strongestTopic(progress)
  const mastered = progress.filter((item) => item.masteryLevel >= 75).length
  const weakest = progress.length > 0 ? progress[0] : null

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-violet-700">
            <BarChart3 size={13} />
            Progress
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 text-balance sm:text-4xl">
            See what is sticking.
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
            Mastery moves after every quiz. The lowest bars are the topics to revise
            next, not a judgement of how far you have come.
          </p>
        </div>

        <Link
          to="/exam"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500"
        >
          <Sparkles size={15} />
          Build a revision plan
        </Link>
      </div>

      {status === 'loading' && (
        <div className="mt-10 flex min-h-[220px] items-center justify-center rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
            <LoaderCircle size={18} className="animate-spin text-violet-600" />
            Loading your progress…
          </div>
        </div>
      )}

      {status === 'error' && (
        <div className="mt-10 flex min-h-[220px] flex-col items-center justify-center rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
            <AlertCircle size={24} />
          </span>
          <h3 className="mt-4 font-display text-lg font-bold text-rose-950">
            We could not load your progress
          </h3>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-rose-800">
            {error}
          </p>
          <button
            type="button"
            onClick={() => {
              setStatus('loading')
              setError('')
              setReloadKey((key) => key + 1)
            }}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500"
          >
            <RefreshCw size={14} />
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && progress.length === 0 && attempts.length === 0 && (
        <div className="mt-10 flex min-h-[280px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
            <Target size={26} />
          </span>
          <h3 className="mt-4 font-display text-xl font-bold text-slate-950">
            No quiz attempts yet
          </h3>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
            Build a revision plan, take the quiz and your topic mastery will appear
            here after the first attempt.
          </p>
          <Link
            to="/exam"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
          >
            Start Exam Prep
            <ArrowRight size={15} />
          </Link>
        </div>
      )}

      {status === 'ready' && (progress.length > 0 || attempts.length > 0) && (
        <div className="mt-8 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                <GraduationCap size={18} />
              </span>
              <p className="mt-4 font-display text-2xl font-bold text-slate-950">
                {attempts.length}
              </p>
              <p className="text-sm font-medium text-slate-600">Quizzes taken</p>
              <p className="mt-2 text-xs text-slate-400">
                {attempts.length === 1 ? 'One attempt saved' : `${attempts.length} attempts saved`}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                <Target size={18} />
              </span>
              <p className="mt-4 font-display text-2xl font-bold text-slate-950">
                {average === null ? '—' : `${average}%`}
              </p>
              <p className="text-sm font-medium text-slate-600">Quiz average</p>
              <p className="mt-2 text-xs text-slate-400">
                {average === null ? 'Take a quiz to see this' : 'Across all saved attempts'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Trophy size={18} />
              </span>
              <p className="mt-4 font-display text-2xl font-bold text-slate-950">
                {mastered}
              </p>
              <p className="text-sm font-medium text-slate-600">Topics mastered</p>
              <p className="mt-2 text-xs text-slate-400">
                {progress.length} topic{progress.length === 1 ? '' : 's'} tracked
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Sparkles size={18} />
              </span>
              <p className="mt-4 truncate font-display text-xl font-bold text-slate-950">
                {best?.topic ?? '—'}
              </p>
              <p className="text-sm font-medium text-slate-600">Strongest topic</p>
              <p className="mt-2 text-xs text-slate-400">
                {best ? `${best.masteryLevel}% mastery` : 'No topic data yet'}
              </p>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Topic mastery
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Weakest first. Each attempt moves the average.
                  </p>
                </div>
                {weakest && (
                  <span className="hidden rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-700 sm:inline">
                    Start with {weakest.topic}
                  </span>
                )}
              </div>

              {progress.length === 0 ? (
                <p className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-5 text-sm leading-relaxed text-slate-500">
                  Topic bars appear after your first quiz. Recent attempts are still
                  listed next to this card.
                </p>
              ) : (
                <div className="mt-6 space-y-5">
                  {progress.map((item) => {
                    const tone = masteryTone(item.masteryLevel)
                    return (
                      <div key={item.topic}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-800">
                              {item.topic}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {item.subject} · {item.attempts}{' '}
                              {item.attempts === 1 ? 'quiz' : 'quizzes'} · {item.correct}{' '}
                              correct
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${tone.badge}`}
                            >
                              {tone.label}
                            </span>
                            <span className="text-xs font-semibold text-slate-500">
                              {item.masteryLevel}%
                            </span>
                          </div>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${tone.bar}`}
                            style={{ width: `${item.masteryLevel}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              <div className="mt-6 flex gap-2.5 rounded-2xl bg-violet-50 p-3.5 text-xs leading-relaxed text-violet-900">
                <Sparkles size={15} className="mt-0.5 shrink-0" />
                <p>
                  <span className="font-semibold">Suggested next:</span>{' '}
                  {weakest
                    ? `revise ${weakest.topic} before your next attempt.`
                    : 'take a quiz to start tracking mastery.'}
                </p>
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Recent attempts
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Your last {attempts.length > 0 ? Math.min(attempts.length, 8) : 0}{' '}
                quiz results.
              </p>

              {attempts.length === 0 ? (
                <p className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-5 text-sm leading-relaxed text-slate-500">
                  No attempts yet. Your scores will appear here.
                </p>
              ) : (
                <ul className="mt-5 divide-y divide-slate-100">
                  {attempts.slice(0, 8).map((attempt) => {
                    const tone = masteryTone(attempt.percentage)
                    return (
                      <li key={attempt.id} className="py-3.5 first:pt-0 last:pb-0">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-800">
                              {attempt.quizTitle}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-slate-400">
                              {attempt.topic} · {formatRelativeTime(attempt.createdAt)}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${tone.badge}`}
                          >
                            {attempt.score}/{attempt.total}
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${tone.bar}`}
                            style={{ width: `${attempt.percentage}%` }}
                          />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}

              <Link
                to="/exam"
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 transition hover:text-violet-600"
              >
                Build another quiz
                <ArrowRight size={13} />
              </Link>
            </section>
          </div>

          {isDemo && (
            <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900/80">
              Demo mode stores this progress in the current browser tab. Add Supabase
              credentials to keep mastery across devices and sessions.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
