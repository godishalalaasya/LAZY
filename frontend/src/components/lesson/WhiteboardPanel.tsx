import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  PencilRuler,
  Shapes,
} from 'lucide-react'
import { modeNames } from '../../data/mock'
import type {
  AnswerEvaluationState,
  LessonDetail,
  LessonStep,
  WhiteboardElement,
} from '../../types/lesson'
import CheckpointCard from './CheckpointCard'
import type { CheckpointAction } from './CheckpointCard'

interface WhiteboardPanelProps {
  lesson: LessonDetail
  step: LessonStep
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

/** A deliberately simple Phase 2 graph. Recharts arrives with the real whiteboard. */
function GraphPreview({ data }: { data: number[] }) {
  const width = 560
  const height = 200
  const padding = 28
  const values = data.length > 0 ? data : [0]
  const max = Math.max(...values)
  const min = Math.min(...values)
  const range = max - min || 1
  const lastIndex = Math.max(values.length - 1, 1)

  const points = values.map((value, index) => ({
    x: padding + (index / lastIndex) * (width - padding * 2),
    y: height - padding - ((value - min) / range) * (height - padding * 2),
  }))

  const line = points.map((point) => `${point.x},${point.y}`).join(' ')
  const area = `${padding},${height - padding} ${line} ${
    width - padding
  },${height - padding}`

  return (
    <div className="rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-slate-500">
        <span>Graph preview</span>
        <span>
          min {min} · max {max}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-40 w-full"
        role="img"
        aria-label={`Graph of the current idea from ${min} to ${max}`}
      >
        <defs>
          <linearGradient id="lesson-graph-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 1, 2, 3].map((lineIndex) => {
          const y = padding + (lineIndex / 3) * (height - padding * 2)
          return (
            <line
              key={lineIndex}
              x1={padding}
              y1={y}
              x2={width - padding}
              y2={y}
              stroke="#e2e8f0"
              strokeWidth="1"
            />
          )
        })}

        <line
          x1={padding}
          y1={height - padding}
          x2={width - padding}
          y2={height - padding}
          stroke="#cbd5e1"
          strokeWidth="1.5"
        />
        <line
          x1={padding}
          y1={padding}
          x2={padding}
          y2={height - padding}
          stroke="#cbd5e1"
          strokeWidth="1.5"
        />

        <polygon points={area} fill="url(#lesson-graph-fill)" />
        <polyline
          points={line}
          fill="none"
          stroke="#059669"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((point, index) => (
          <circle
            key={index}
            cx={point.x}
            cy={point.y}
            r="4.5"
            fill="#ffffff"
            stroke="#059669"
            strokeWidth="2.5"
          />
        ))}
      </svg>
    </div>
  )
}

function WhiteboardElementView({ element }: { element: WhiteboardElement }) {
  switch (element.type) {
    case 'text':
      return (
        <p className="text-[15px] leading-relaxed text-slate-700">{element.content}</p>
      )

    case 'equation':
      return (
        <div className="rounded-2xl border border-slate-200 bg-white/90 px-5 py-6 text-center shadow-sm">
          <p className="font-serif text-2xl italic tracking-tight text-slate-900 sm:text-3xl">
            {element.content}
          </p>
        </div>
      )

    case 'graph':
      return <GraphPreview data={element.data} />

    case 'diagram':
      return (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-5 py-7 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
            <Shapes size={21} />
          </span>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Diagram
          </p>
          <p className="mt-1 text-sm text-slate-700">{element.shape}</p>
        </div>
      )

    default:
      return null
  }
}

export default function WhiteboardPanel({
  lesson,
  step,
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
  const totalSteps = lesson.steps.length
  const isFirst = step.step === 1
  const isLast = step.step === totalSteps
  const progress = Math.round((step.step / totalSteps) * 100)

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-white">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <PencilRuler size={16} className="text-emerald-600" />
          Whiteboard
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${modeAccent[lesson.mode]}`}
          >
            {modeNames[lesson.mode]}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
            {difficultyLabels[lesson.difficulty]}
          </span>
        </div>
      </div>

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

          <div className="mt-7 space-y-4">
            {step.elements.map((element, index) => (
              <WhiteboardElementView key={`${element.type}-${index}`} element={element} />
            ))}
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

      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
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
