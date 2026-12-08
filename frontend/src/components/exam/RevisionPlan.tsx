import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  GraduationCap,
  ListChecks,
  Play,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type { QuizRecord, QuizTopicPriority } from '../../types/exam'

interface RevisionPlanProps {
  quiz: QuizRecord
  isDemo: boolean
  onStartQuiz: () => void
  onRestart: () => void
}

const priorityStyles: Record<
  QuizTopicPriority,
  { label: string; badge: string; panel: string }
> = {
  high: {
    label: 'Focus first',
    badge: 'bg-violet-100 text-violet-800',
    panel: 'border-violet-200 bg-violet-50/60',
  },
  medium: {
    label: 'Practise',
    badge: 'bg-amber-100 text-amber-800',
    panel: 'border-amber-200 bg-amber-50/60',
  },
  low: {
    label: 'Consolidate',
    badge: 'bg-slate-100 text-slate-700',
    panel: 'border-slate-200 bg-slate-50/60',
  },
}

/** The generated topics and revision plan, before the quiz starts. */
export default function RevisionPlan({
  quiz,
  isDemo,
  onStartQuiz,
  onRestart,
}: RevisionPlanProps) {
  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-slate-950 p-6 text-white shadow-xl shadow-slate-950/10 sm:p-8">
        <div
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-violet-500/25 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-violet-300">
              <Sparkles size={12} />
              Revision plan ready
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-slate-300">
              {quiz.difficulty}
            </span>
            {quiz.sourceFilename && (
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-slate-300">
                <FileText size={11} />
                <span className="truncate">{quiz.sourceFilename}</span>
              </span>
            )}
          </div>

          <h2 className="mt-4 font-display text-2xl font-bold text-balance sm:text-3xl">
            {quiz.title}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
            {quiz.topics.length} key topics, a {quiz.revisionPlan.length}-session
            plan and {quiz.questions.length} practice questions. Work through the
            plan first, then use the quiz to check what stuck.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onStartQuiz}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-violet-50 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-slate-950"
            >
              Start the quiz
              <Play size={15} fill="currentColor" />
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-3 text-sm font-semibold text-slate-400 transition hover:text-white"
            >
              <ArrowLeft size={15} />
              Build a different plan
            </button>
          </div>

          {isDemo && (
            <p className="mt-4 text-[11px] leading-relaxed text-amber-300/90">
              Demo mode: this is the built-in revision-skills quiz, not an AI reading
              of your material.
            </p>
          )}
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
            <ListChecks size={20} />
          </span>
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Key topics
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              The ideas this plan and quiz are built around.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {quiz.topics.map((topic, topicIndex) => {
            const styles = priorityStyles[topic.priority]
            return (
              <article
                key={`${topic.name}-${topicIndex}`}
                className={`rounded-2xl border p-4 ${styles.panel}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <h4 className="text-sm font-bold text-slate-900">{topic.name}</h4>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${styles.badge}`}
                  >
                    {styles.label}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {topic.summary}
                </p>
                {topic.sourcePages.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {topic.sourcePages.map((page) => (
                      <span
                        key={page}
                        className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200"
                      >
                        p. {page}
                      </span>
                    ))}
                  </div>
                )}

                <Link
                  to={`/lessons/new?mode=exam&subject=${encodeURIComponent(quiz.subject)}&topic=${encodeURIComponent(topic.name)}`}
                  className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-violet-700 transition hover:text-violet-600"
                >
                  <GraduationCap size={12} />
                  Teach this topic
                </Link>
              </article>
            )
          })}
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <CalendarDays size={20} />
          </span>
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Revision plan
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Short sessions beat one long reread. Tick tasks off as you go.
            </p>
          </div>
        </div>

        <ol className="mt-6 space-y-4">
          {quiz.revisionPlan.map((session) => (
            <li
              key={session.day}
              className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white">
                  {session.day}
                </span>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-slate-900">{session.title}</h4>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                    {session.focus}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200">
                  <Clock3 size={11} />
                  {session.minutes} min
                </span>
              </div>

              <ul className="mt-3 space-y-1.5 pl-12">
                {session.tasks.map((task, taskIndex) => (
                  <li
                    key={`${session.day}-${taskIndex}`}
                    className="flex items-start gap-2 text-xs leading-relaxed text-slate-600"
                  >
                    <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-600" />
                    {task}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>

        <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-slate-500">
            Ready? The quiz gives you a score, explanations and a per-topic mastery
            update.
          </p>
          <button
            type="button"
            onClick={onStartQuiz}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
          >
            Start the quiz
            <Play size={14} fill="currentColor" />
          </button>
        </div>
      </section>
    </div>
  )
}
