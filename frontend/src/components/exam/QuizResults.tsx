import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Sparkles,
  TrendingUp,
  XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { summariseTopics } from '../../lib/gradeQuiz'
import type { QuizRecord, QuizResult } from '../../types/exam'

interface QuizResultsProps {
  quiz: QuizRecord
  answers: Record<string, number>
  result: QuizResult
  saveState: 'saving' | 'saved' | 'error'
  saveError: string | null
  onRetrySave: () => void
  onRetake: () => void
  onNewQuiz: () => void
}

const optionLetters = ['A', 'B', 'C', 'D']

function scoreMessage(percentage: number): { title: string; text: string; tone: string } {
  if (percentage >= 80) {
    return {
      title: 'Strong result',
      text: 'You have a solid grasp of these topics. Keep the weaker ones in your next revision session.',
      tone: 'text-emerald-300',
    }
  }

  if (percentage >= 60) {
    return {
      title: 'Getting there',
      text: 'The core ideas are landing. Review the explanations below, then try the quiz again.',
      tone: 'text-amber-300',
    }
  }

  return {
    title: 'Another pass will help',
    text: 'Do not reread everything. Start with the topics below that need work, then retake the quiz.',
    tone: 'text-rose-300',
  }
}

/** Score, per-topic mastery and a review of every question. */
export default function QuizResults({
  quiz,
  answers,
  result,
  saveState,
  saveError,
  onRetrySave,
  onRetake,
  onNewQuiz,
}: QuizResultsProps) {
  const topics = summariseTopics(result)
  const message = scoreMessage(result.percentage)

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-slate-950 p-6 text-white shadow-xl shadow-slate-950/10 sm:p-8">
        <div
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-violet-500/25 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
          <div className="flex h-28 w-28 flex-col items-center justify-center rounded-3xl bg-white/10 ring-1 ring-white/15">
            <span className="font-display text-4xl font-bold">{result.percentage}%</span>
            <span className="mt-1 text-xs font-semibold text-slate-300">
              {result.score} / {result.total}
            </span>
          </div>

          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-violet-300">
              <Award size={12} />
              Quiz complete
            </span>
            <h2 className={`mt-3 font-display text-2xl font-bold sm:text-3xl ${message.tone}`}>
              {message.title}
            </h2>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-300">
              {message.text}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {saveState === 'saving' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-300">
                  <LoaderCircle size={12} className="animate-spin" />
                  Saving progress…
                </span>
              )}
              {saveState === 'saved' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-200">
                  <CheckCircle2 size={12} />
                  Progress saved
                </span>
              )}
              {saveState === 'error' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-2.5 py-1 text-[11px] font-semibold text-rose-200">
                  <AlertCircle size={12} />
                  Progress not saved
                </span>
              )}
              <Link
                to="/progress"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:bg-white/15"
              >
                <TrendingUp size={12} />
                View progress
              </Link>
            </div>
          </div>
        </div>
      </section>

      {saveState === 'error' && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs leading-relaxed text-rose-700 sm:flex-row sm:items-center"
        >
          <AlertCircle size={16} className="shrink-0" />
          <p className="flex-1">
            {saveError ?? 'Your result could not be saved.'} Your score is still shown
            below, so you can review the explanations.
          </p>
          <button
            type="button"
            onClick={onRetrySave}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3 py-2 font-semibold text-rose-700 transition hover:bg-rose-100"
          >
            <RefreshCw size={13} />
            Try again
          </button>
        </div>
      )}

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
            <Sparkles size={20} />
          </span>
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Topic breakdown
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Where the marks came from, and what to revise next.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {topics.map((topic) => {
            const tone =
              topic.percentage >= 80
                ? 'from-emerald-500 to-teal-400'
                : topic.percentage >= 50
                  ? 'from-amber-500 to-orange-400'
                  : 'from-rose-500 to-pink-400'

            return (
              <div key={topic.topic}>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-medium text-slate-700">
                    {topic.topic}
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-slate-500">
                    {topic.correct}/{topic.total} · {topic.percentage}%
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${tone}`}
                    style={{ width: `${topic.percentage}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Review every question
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              The correct answer is highlighted, with the reasoning behind it.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
            {result.score} correct
          </span>
        </div>

        <ol className="mt-6 space-y-5">
          {quiz.questions.map((question, index) => {
            const selectedIndex = answers[question.id]
            const isCorrect = selectedIndex === question.correctIndex

            return (
              <li
                key={question.id}
                className="rounded-2xl border border-slate-200 p-4 sm:p-5"
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                      isCorrect
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {isCorrect ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-relaxed text-slate-900">
                      {index + 1}. {question.prompt}
                    </p>
                    <p className="mt-1 text-[11px] font-medium text-slate-400">
                      {question.topic}
                    </p>
                  </div>
                </div>

                <div className="mt-3 space-y-1.5 pl-9">
                  {question.options.map((option, optionIndex) => {
                    const correct = optionIndex === question.correctIndex
                    const chosen = optionIndex === selectedIndex

                    return (
                      <div
                        key={`${question.id}-${optionIndex}`}
                        className={`flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-xs leading-relaxed ${
                          correct
                            ? 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200'
                            : chosen
                              ? 'bg-rose-50 text-rose-900 ring-1 ring-rose-200'
                              : 'text-slate-600'
                        }`}
                      >
                        <span className="font-bold">{optionLetters[optionIndex]}</span>
                        <span className="flex-1">{option}</span>
                        {correct && (
                          <span className="shrink-0 font-semibold text-emerald-700">
                            Correct
                          </span>
                        )}
                        {chosen && !correct && (
                          <span className="shrink-0 font-semibold text-rose-700">
                            Your answer
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>

                <p className="mt-3 rounded-xl bg-slate-50 p-3 pl-3 text-xs leading-relaxed text-slate-600">
                  <span className="font-semibold text-slate-800">Why: </span>
                  {question.explanation}
                </p>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <p className="text-xs leading-relaxed text-slate-500">
          A retake uses the same questions. A new plan can read the same document
          again with a different focus.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onRetake}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
          >
            <RotateCcw size={15} />
            Retake quiz
          </button>
          <button
            type="button"
            onClick={onNewQuiz}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
          >
            Build a new plan
            <ArrowRight size={15} />
          </button>
        </div>
      </section>
    </div>
  )
}
