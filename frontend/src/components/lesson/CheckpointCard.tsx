import {
  ArrowRight,
  CheckCircle2,
  CircleHelp,
  Lightbulb,
  LoaderCircle,
  MessageCircle,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import type {
  AnswerEvaluationState,
  AnswerVerdict,
  LearningMode,
} from '../../types/lesson'

/** Which checkpoint request is running, so only one button shows a spinner. */
export type CheckpointAction = 'hint' | 'evaluate'

interface CheckpointCardProps {
  stepNumber: number
  totalSteps: number
  question: string
  mode: LearningMode
  /** Feedback for this step, or null before the first check. */
  evaluation: AnswerEvaluationState | null
  /** A hint from `generate-hint`, shown until the answer is checked again. */
  hint: string | null
  pending: CheckpointAction | null
  error: string | null
  onCheck: (answer: string) => void
  onHint: () => void
  onContinue: () => void
  onDiscuss: () => void
}

const answerPlaceholders: Record<LearningMode, string> = {
  topic: 'Explain the idea in your own words…',
  homework: 'Show the step you would try first…',
  exam: 'Write the answer you would give in the exam…',
}

const verdictStyles: Record<
  AnswerVerdict,
  { label: string; icon: typeof CheckCircle2; badge: string; panel: string }
> = {
  correct: {
    label: 'Correct',
    icon: CheckCircle2,
    badge: 'bg-emerald-100 text-emerald-800',
    panel: 'border-emerald-200 bg-emerald-50/80',
  },
  partial: {
    label: 'Almost there',
    icon: CircleHelp,
    badge: 'bg-amber-100 text-amber-800',
    panel: 'border-amber-200 bg-amber-50/80',
  },
  incorrect: {
    label: 'Not quite yet',
    icon: XCircle,
    badge: 'bg-rose-100 text-rose-800',
    panel: 'border-rose-200 bg-rose-50/80',
  },
}

/**
 * The checkpoint under a whiteboard step.
 *
 * It owns only the answer draft. Checking, hints and navigation call back to
 * the lesson page, which knows the lesson id and talks to the AI functions.
 * `key={step.step}` in the whiteboard resets the draft on every step.
 */
export default function CheckpointCard({
  stepNumber,
  totalSteps,
  question,
  mode,
  evaluation,
  hint,
  pending,
  error,
  onCheck,
  onHint,
  onContinue,
  onDiscuss,
}: CheckpointCardProps) {
  const [answer, setAnswer] = useState('')
  const busy = pending !== null
  const isLastStep = stepNumber === totalSteps
  const passed = evaluation?.canAdvance === true
  const styles = evaluation ? verdictStyles[evaluation.verdict] : null
  const VerdictIcon = styles?.icon

  return (
    <div className="mt-7 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-emerald-800">
        <Lightbulb size={15} />
        Checkpoint
      </div>
      <p className="mt-2 text-[15px] font-medium leading-relaxed text-emerald-950">
        {question}
      </p>

      {evaluation && styles && VerdictIcon && (
        <div
          role="status"
          className={`mt-4 rounded-xl border p-3.5 ${styles.panel}`}
        >
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${styles.badge}`}
          >
            <VerdictIcon size={12} />
            {styles.label}
          </span>
          <p className="mt-2 text-sm leading-relaxed text-slate-800">
            {evaluation.feedback}
          </p>

          {evaluation.hint && (
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              <span className="font-semibold">Hint: </span>
              {evaluation.hint}
            </p>
          )}

          {evaluation.followUpQuestion && (
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              <span className="font-semibold">Think about: </span>
              {evaluation.followUpQuestion}
            </p>
          )}

          {passed && (
            <button
              type="button"
              onClick={onContinue}
              className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
            >
              {isLastStep ? 'Finish lesson' : `Continue to step ${stepNumber + 1}`}
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      )}

      {hint && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-800">
            <Lightbulb size={13} />
            Hint
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-amber-950">{hint}</p>
        </div>
      )}

      {!passed && (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const trimmed = answer.trim()
            if (!trimmed || busy) return
            onCheck(trimmed)
          }}
          className="mt-4"
        >
          <label htmlFor={`checkpoint-answer-${stepNumber}`} className="sr-only">
            Your answer to the checkpoint
          </label>
          <textarea
            id={`checkpoint-answer-${stepNumber}`}
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            rows={3}
            maxLength={2000}
            disabled={busy}
            placeholder={answerPlaceholders[mode]}
            className="w-full resize-none rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-50 disabled:text-slate-500"
          />

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={busy || answer.trim().length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-emerald-300"
            >
              {pending === 'evaluate' && (
                <LoaderCircle size={14} className="animate-spin" />
              )}
              {pending === 'evaluate'
                ? 'Checking…'
                : evaluation
                  ? 'Check again'
                  : 'Check answer'}
            </button>

            <button
              type="button"
              onClick={onHint}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pending === 'hint' ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <Lightbulb size={14} />
              )}
              {pending === 'hint' ? 'Thinking…' : hint ? 'Another hint' : 'Get a hint'}
            </button>

            <button
              type="button"
              onClick={onDiscuss}
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
            >
              <MessageCircle size={14} />
              Discuss in chat
            </button>
          </div>

          {error && (
            <p role="alert" className="mt-2 text-xs leading-relaxed text-rose-700">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  )
}
