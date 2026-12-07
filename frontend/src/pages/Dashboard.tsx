import { LoaderCircle, Play, Sparkles, TrendingUp } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import {
  dashboardStats,
  modeNames,
  topicMastery,
  weeklyActivity,
  type DashboardStat,
} from '../data/mock'
import { listLessons } from '../services/lessonService'
import type { LearningMode, LessonSummary } from '../types/lesson'

const toneStyles: Record<DashboardStat['tone'], string> = {
  emerald: 'bg-emerald-100 text-emerald-700',
  amber: 'bg-amber-100 text-amber-700',
  violet: 'bg-violet-100 text-violet-700',
  sky: 'bg-sky-100 text-sky-700',
}

const modePill: Record<LearningMode, string> = {
  topic: 'bg-emerald-50 text-emerald-700',
  homework: 'bg-amber-50 text-amber-700',
  exam: 'bg-violet-50 text-violet-700',
}

const modeTile: Record<LearningMode, string> = {
  topic: 'bg-emerald-100 text-emerald-700',
  homework: 'bg-amber-100 text-amber-700',
  exam: 'bg-violet-100 text-violet-700',
}

// Evaluated once when the module loads, keeping render pure.
const todayLabel = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
}).format(new Date())

export default function Dashboard() {
  const { displayName } = useAuth()
  // `null` means "still loading", so an empty account is distinguishable.
  const [lessons, setLessons] = useState<LessonSummary[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    listLessons()
      .then((nextLessons) => {
        if (active) setLessons(nextLessons)
      })
      .catch((error) => {
        console.error('Could not load lessons:', error)
        if (active) {
          setLoadError(error instanceof Error ? error.message : 'Could not load your lessons.')
          setLessons([])
        }
      })

    return () => {
      active = false
    }
  }, [])

  const loading = lessons === null
  const lessonList = lessons ?? []
  const lessonCount = lessonList.length
  const featured = lessonList[0]

  // Only the first stat is real for now; the rest arrive in later phases.
  const stats = dashboardStats.map((stat) =>
    stat.label === 'Lessons in progress'
      ? {
          ...stat,
          value: String(lessonCount),
          hint: lessonCount === 1 ? 'One lesson saved' : `${lessonCount} lessons saved`,
        }
      : stat,
  )

  const bestDay = weeklyActivity.reduce((best, day) =>
    day.minutes > best.minutes ? day : best,
  )
  const maxMinutes = bestDay.minutes
  const totalMinutes = weeklyActivity.reduce((total, day) => total + day.minutes, 0)
  const totalTime = `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`

  return (
    <div>
      <div>
        <p className="text-sm font-medium text-emerald-700">{todayLabel}</p>
        <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-950">
          Welcome back, {displayName}.
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Pick up where you left off, or start something new.
        </p>
      </div>

      {/* Mock statistics */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${toneStyles[stat.tone]}`}
            >
              <stat.icon size={18} />
            </span>
            <p className="mt-4 font-display text-2xl font-bold text-slate-950">
              {stat.value}
            </p>
            <p className="text-sm font-medium text-slate-600">{stat.label}</p>
            <p className="mt-2 text-xs text-slate-400">{stat.hint}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {/* Continue learning */}
          {loading ? (
            <section className="flex min-h-[220px] items-center justify-center rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
              <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
                <LoaderCircle size={18} className="animate-spin text-emerald-600" />
                Loading your lessons…
              </div>
            </section>
          ) : featured ? (
            <section className="relative overflow-hidden rounded-3xl bg-slate-950 p-6 text-white shadow-xl shadow-slate-950/10 sm:p-8">
              <div
                className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-emerald-500/25 blur-3xl"
                aria-hidden="true"
              />
              <div className="relative">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                    <Sparkles size={12} />
                    Continue learning
                  </span>
                  <span className="text-xs text-slate-400">{featured.lastOpened}</span>
                </div>

                <h3 className="mt-4 font-display text-2xl font-bold sm:text-3xl">
                  {featured.title}
                </h3>
                <p className="mt-1 text-sm text-slate-300">
                  {featured.subject} · Step {featured.step} of {featured.totalSteps}
                </p>

                <div className="mt-6 flex items-center gap-3">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300"
                      style={{ width: `${featured.progress}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-emerald-300">
                    {featured.progress}%
                  </span>
                </div>

                <Link
                  to={`/lessons/${featured.id}`}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-slate-950"
                >
                  {featured.progress >= 100 ? 'Review lesson' : 'Resume lesson'}
                  <Play size={15} fill="currentColor" />
                </Link>
              </div>
            </section>
          ) : (
            <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div
                className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-emerald-200/40 blur-3xl"
                aria-hidden="true"
              />
              <div className="relative">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <Sparkles size={20} />
                </span>
                <h3 className="mt-4 font-display text-2xl font-bold text-slate-950">
                  Your first lesson starts here.
                </h3>
                <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-600">
                  Pick a mode, name a topic and the tutor will build a lesson you can
                  resume any time.
                </p>
                <Link
                  to="/lessons/new"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500"
                >
                  Create a lesson
                  <Play size={15} fill="currentColor" />
                </Link>
              </div>
            </section>
          )}

          {/* Recent lessons */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Recent lessons
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Jump back into an active lesson.
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                {loading ? '…' : `${lessonCount} active`}
              </span>
            </div>

            {loading ? (
              <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
                <LoaderCircle size={16} className="animate-spin text-emerald-600" />
                Loading your lessons…
              </div>
            ) : loadError ? (
              <div
                role="alert"
                className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs leading-relaxed text-rose-700"
              >
                {loadError}
              </div>
            ) : lessonCount === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                <p className="text-sm font-semibold text-slate-900">No lessons yet</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Your saved lessons will appear here once you create one.
                </p>
                <Link
                  to="/lessons/new"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 transition hover:text-emerald-600"
                >
                  Start a lesson
                  <Play size={12} fill="currentColor" />
                </Link>
              </div>
            ) : (
              <ul className="mt-5 divide-y divide-slate-100">
                {lessonList.map((lesson) => (
                  <li
                    key={lesson.id}
                    className="flex items-center gap-3 py-4 first:pt-0 last:pb-0 sm:gap-4"
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${modeTile[lesson.mode]}`}
                    >
                      {lesson.title.charAt(0)}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {lesson.title}
                        </p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${modePill[lesson.mode]}`}
                        >
                          {modeNames[lesson.mode]}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {lesson.subject} · Step {lesson.step} of {lesson.totalSteps} ·{' '}
                        {lesson.lastOpened}
                      </p>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                          style={{ width: `${lesson.progress}%` }}
                        />
                      </div>
                    </div>

                    <Link
                      to={`/lessons/${lesson.id}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                      aria-label={`Resume ${lesson.title}`}
                    >
                      <Play size={14} fill="currentColor" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-6">
          {/* Study activity */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Study activity
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">Last 7 days</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                <TrendingUp size={12} />
                {totalTime}
              </span>
            </div>

            <div className="mt-6 flex items-end gap-2">
              {weeklyActivity.map((day) => (
                <div key={day.day} className="flex flex-1 flex-col items-center gap-2">
                  <div
                    className="flex h-32 w-full items-end rounded-lg bg-slate-50"
                    title={`${day.minutes} minutes`}
                  >
                    <div
                      className={`w-full rounded-t-lg ${
                        day.minutes === maxMinutes
                          ? 'bg-gradient-to-t from-emerald-600 to-teal-400'
                          : 'bg-slate-200'
                      }`}
                      style={{ height: `${(day.minutes / maxMinutes) * 100}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-400">{day.day}</span>
                </div>
              ))}
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              You studied <span className="font-semibold text-slate-700">{totalTime}</span>{' '}
              in the last 7 days. Best day: {bestDay.day}.
            </p>
          </section>

          {/* Topic mastery */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-display text-lg font-bold text-slate-900">Topic mastery</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Where you are strong and what to revisit.
            </p>

            <div className="mt-5 space-y-4">
              {topicMastery.map((topic) => (
                <div key={topic.topic}>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-slate-700">{topic.topic}</span>
                    <span className="text-xs text-slate-500">{topic.level}%</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                      style={{ width: `${topic.level}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex gap-2.5 rounded-2xl bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
              <Sparkles size={15} className="mt-0.5 shrink-0" />
              <p>
                <span className="font-semibold">Suggested next:</span> revisit trigonometry
                identities before your next quiz.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
