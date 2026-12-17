import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  History,
  PencilRuler,
} from 'lucide-react'
import { useState } from 'react'
import { modeNames } from '../../data/mock'
import type {
  AnswerEvaluationState,
  LessonDetail,
  LessonStep,
} from '../../types/lesson'
import Whiteboard from '../whiteboard/Whiteboard'
import CheckpointCard from './CheckpointCard'
import type { CheckpointAction } from './CheckpointCard'

interface WhiteboardPanelProps {
  lesson: LessonDetail
  step: LessonStep
  /** The highest step the student has reached in this visit. */
  highestStepSeen: number
  /** Feedback and hints belong to the current step; the page clears them on navigation. */
  evaluation: AnswerEvaluationState | null
  hint: string | null
  checkpointPending: CheckpointAction | null
  checkpointError: string | null
  onCheckAnswer: (answer: string) => void
  onHint: () => void
  onContinue: () => void
  onPrevious: () => void
  onNext: () => void
  onGoToStep: (step: number) => void
  onDiscuss: () => void
}

const difficultyLabels: Record<LessonDetail['difficulty'], string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
}

const modeAccent: Record<LessonDetail['mode'], string> = {
  topic: 'bg-emerald-100 text-emerald-700',
  homework: 'bg-amber-100 text-amber-700',
  exam: 'bg-violet-100 text-violet-700',
}

export default function WhiteboardPanel({
  lesson,
  step,
  highestStepSeen,
  evaluation,
  hint,
  checkpointPending,
  checkpointError,
  onCheckAnswer,
  onHint,
  onContinue,
  onPrevious,
  onNext,
  onGoToStep,
  onDiscuss,
}: WhiteboardPanelProps) {
  const [historyOpen, setHistoryOpen] = useState(false)

  const totalSteps = lesson.steps.length
  const isFirst = step.step === 1
  const isLast = step.step === totalSteps
  const progress = Math.round((step.step / totalSteps) * 100)

  // History only lists steps the student has already reached. Showing every
  // future title would spoil the lesson, and the footer dots can still jump
  // forward for anyone who wants to.
  const visitedSteps = lesson.steps.filter(
    (lessonStep) => lessonStep.step <= highestStepSeen,
  )

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-white">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <PencilRuler size={16} className="text-emerald-600" />
          Whiteboard
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHistoryOpen((open) => !open)}
            aria-expanded={historyOpen}
            aria-controls="whiteboard-step-history"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
              historyOpen
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <History size={14} />
            <span className="hidden sm:inline">History</span>
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] tabular-nums text-slate-600">
              {visitedSteps.length}
            </span>
          </button>

          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${modeAccent[lesson.mode]}`}
          >
            {modeNames[lesson.mode]}
          </span>
          <span className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-600 sm:inline">
            {difficultyLabels[lesson.difficulty]}
          </span>
        </div>
      </div>

      {historyOpen && (
        <div
          id="whiteboard-step-history"
          className="shrink-0 border-b border-slate-200 bg-slate-50/80"
        >
          <div className="mx-auto max-w-3xl px-5 py-3 sm:px-8">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                Step history
              </p>
              <p className="text-[10px] font-semibold text-slate-400">
                {visitedSteps.length} of {totalSteps} visited
              </p>
            </div>

            <ol className="mt-2 flex max-h-40 flex-col gap-1 overflow-y-auto pr-1">
              {visitedSteps.map((historyStep) => {
                const isCurrent = historyStep.step === step.step

                return (
                  <li key={historyStep.step}>
                    <button
                      type="button"
                      onClick={() => {
                        onGoToStep(historyStep.step)
                        setHistoryOpen(false)
                      }}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-1.5 text-left transition ${
                        isCurrent
                          ? 'border-emerald-200 bg-white text-slate-900 shadow-sm'
                          : 'border-transparent text-slate-600 hover:border-slate-200 hover:bg-white'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                          isCurrent
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {historyStep.step}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-xs font-semibold sm:text-sm">
                        {historyStep.title}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                          isCurrent
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {isCurrent ? 'Current' : 'Visited'}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>

            {visitedSteps.length < totalSteps && (
              <p className="mt-2 text-[11px] text-slate-400">
                New steps appear here as you move forward.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="grid-paper min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#fcfdfb]">
        <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8 sm:py-10">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700">
              Step {step.step} of {totalSteps}
            </span>
            <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />
            <span className="text-[11px] font-semibold text-slate-400">{progress}%</span>
          </div>

          <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-slate-950 text-balance sm:text-3xl">
            {step.title}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
            {step.explanation}
          </p>

          <div className="mt-7">
            <Whiteboard elements={step.elements} />
          </div>

          {step.checkpointQuestion ? (
            <CheckpointCard
              key={step.step}
              stepNumber={step.step}
              totalSteps={totalSteps}
              question={step.checkpointQuestion}
              mode={lesson.mode}
              evaluation={evaluation}
              hint={hint}
              pending={checkpointPending}
              error={checkpointError}
              onCheck={onCheckAnswer}
              onHint={onHint}
              onContinue={onContinue}
              onDiscuss={onDiscuss}
            />
          ) : (
            <div className="mt-7 rounded-2xl border border-emerald-300 bg-emerald-600 p-5 text-white">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-emerald-100">
                <CheckCircle2 size={16} />
                Lesson complete
              </div>
              <p className="mt-2 text-sm leading-relaxed text-emerald-50">
                You have reached the last step. Revisit any step, or head back to your
                dashboard and start something new.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
        <button
          type="button"
          onClick={onPrevious}
          disabled={isFirst}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={16} />
          <span className="hidden sm:inline">Previous</span>
        </button>

        <div className="hidden items-center gap-1.5 sm:flex" aria-label="Lesson steps">
          {lesson.steps.map((lessonStep) => (
            <button
              key={lessonStep.step}
              type="button"
              onClick={() => onGoToStep(lessonStep.step)}
              aria-label={`Go to step ${lessonStep.step}: ${lessonStep.title}`}
              aria-current={lessonStep.step === step.step ? 'step' : undefined}
              className={`h-2 rounded-full transition ${
                lessonStep.step === step.step
                  ? 'w-7 bg-emerald-600'
                  : lessonStep.step < step.step
                    ? 'w-2 bg-emerald-300 hover:bg-emerald-400'
                    : 'w-2 bg-slate-200 hover:bg-slate-300'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={onNext}
          disabled={isLast}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>{isLast ? 'Last step' : 'Next step'}</span>
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}
