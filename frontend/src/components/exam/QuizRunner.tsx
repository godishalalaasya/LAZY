import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ListChecks,
} from 'lucide-react'
import { useState } from 'react'
import type { QuizRecord } from '../../types/exam'

interface QuizRunnerProps {
  quiz: QuizRecord
  answers: Record<string, number>
  onSelect: (questionId: string, optionIndex: number) => void
  onSubmit: () => void
}

const optionLetters = ['A', 'B', 'C', 'D']

/**
 * One question at a time.
 *
 * The parent owns the answers so they survive moving between questions. The
 * current index stays local and resets whenever this component is remounted
 * with a new quiz.
 */
export default function QuizRunner({
  quiz,
  answers,
  onSelect,
  onSubmit,
}: QuizRunnerProps) {
  const [index, setIndex] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const total = quiz.questions.length
  const question = quiz.questions[index]
  const answeredCount = quiz.questions.filter(
    (item) => answers[item.id] !== undefined,
  ).length
  const selected = answers[question.id]
  const isLast = index === total - 1

  const goTo = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= total) return
    setIndex(nextIndex)
    setError(null)
  }

  const handleSubmit = () => {
    if (answeredCount < total) {
      const firstUnanswered = quiz.questions.findIndex(
        (item) => answers[item.id] === undefined,
      )
      setError(
        `Answer all ${total} questions first. ${total - answeredCount} still ${
          total - answeredCount === 1 ? 'needs' : 'need'
        } an answer.`,
      )
      if (firstUnanswered >= 0) setIndex(firstUnanswered)
      return
    }

    setError(null)
    onSubmit()
  }

  return (
    <div className="mx-auto max-w-3xl">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-violet-700">
              <ListChecks size={12} />
              Practice quiz
            </p>
            <h2 className="mt-1 truncate font-display text-lg font-bold text-slate-950 sm:text-xl">
              {quiz.title}
            </h2>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
            {answeredCount} of {total} answered
          </span>
        </div>

        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-400 transition-all duration-300"
            style={{ width: `${(answeredCount / total) * 100}%` }}
          />
        </div>

        <div className="mt-7 flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-violet-700">
            Question {index + 1} of {total}
          </span>
          <span className="h-px flex-1 bg-slate-100" aria-hidden="true" />
          <span className="text-[11px] font-semibold text-slate-400">
            {question.topic}
          </span>
        </div>

        <h3 className="mt-3 font-display text-xl font-bold leading-snug text-slate-950 text-balance sm:text-2xl">
          {question.prompt}
        </h3>

        <div className="mt-5 space-y-2.5">
          {question.options.map((option, optionIndex) => {
            const isSelected = selected === optionIndex
            return (
              <button
                key={`${question.id}-${optionIndex}`}
                type="button"
                onClick={() => {
                  onSelect(question.id, optionIndex)
                  setError(null)
                }}
                aria-pressed={isSelected}
                className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition sm:p-4 ${
                  isSelected
                    ? 'border-violet-500 bg-violet-50 ring-1 ring-violet-500'
                    : 'border-slate-200 bg-white hover:border-violet-300 hover:bg-violet-50/40'
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                    isSelected
                      ? 'bg-violet-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {optionLetters[optionIndex]}
                </span>
                <span className="pt-0.5 text-sm leading-relaxed text-slate-700">
                  {option}
                </span>
                {isSelected && (
                  <CheckCircle2
                    size={17}
                    className="ml-auto mt-0.5 shrink-0 text-violet-600"
                  />
                )}
              </button>
            )
          })}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-relaxed text-rose-700"
          >
            <AlertCircle size={14} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            disabled={index === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={16} />
            <span className="hidden sm:inline">Previous</span>
          </button>

          <div className="order-last flex w-full items-center justify-center gap-1.5 sm:order-none sm:w-auto sm:flex-1">
            {quiz.questions.map((item, itemIndex) => {
              const answered = answers[item.id] !== undefined
              const current = itemIndex === index
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goTo(itemIndex)}
                  aria-label={`Go to question ${itemIndex + 1}`}
                  aria-current={current ? 'step' : undefined}
                  className={`h-2.5 rounded-full transition ${
                    current
                      ? 'w-6 bg-violet-600'
                      : answered
                        ? 'w-2.5 bg-violet-300 hover:bg-violet-400'
                        : 'w-2.5 bg-slate-200 hover:bg-slate-300'
                  }`}
                />
              )
            })}
          </div>

          {isLast ? (
            <button
              type="button"
              onClick={handleSubmit}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
            >
              See results
              <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Next
              <ChevronRight size={16} />
            </button>
          )}
        </div>
      </section>

      <p className="mt-3 text-center text-[11px] leading-relaxed text-slate-400">
        Your answers are scored when you submit. Explanations appear on the results
        screen.
      </p>
    </div>
  )
}
