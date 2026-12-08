import { Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import ExamSetup from '../components/exam/ExamSetup'
import QuizResults from '../components/exam/QuizResults'
import QuizRunner from '../components/exam/QuizRunner'
import RevisionPlan from '../components/exam/RevisionPlan'
import { useAuth } from '../context/useAuth'
import { gradeQuiz } from '../lib/gradeQuiz'
import { generateExamQuiz, saveQuizProgress } from '../services/examService'
import { listDocuments } from '../services/documentService'
import type { DocumentSummary } from '../types/document'
import type {
  CreateQuizInput,
  QuizRecord,
  QuizResult,
} from '../types/exam'

type Stage = 'setup' | 'plan' | 'quiz' | 'results'
type SaveState = 'idle' | 'saving' | 'saved' | 'error'

const stageSteps: { id: Stage; label: string }[] = [
  { id: 'setup', label: 'Plan' },
  { id: 'plan', label: 'Revise' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'results', label: 'Results' },
]

/**
 * Exam Prep flow:
 *   choose material → review topics and plan → take the quiz → see mastery
 *
 * The page owns the quiz, answers and save state so moving between questions
 * never loses work. `save-progress` is called once, after the results appear,
 * so the student sees their score immediately.
 */
export default function ExamPrep() {
  const { isDemo } = useAuth()

  const [stage, setStage] = useState<Stage>('setup')
  const [documents, setDocuments] = useState<DocumentSummary[] | null>(null)
  const [documentsError, setDocumentsError] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [generationError, setGenerationError] = useState<string | null>(null)

  const [quiz, setQuiz] = useState<QuizRecord | null>(null)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [result, setResult] = useState<QuizResult | null>(null)
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [saveError, setSaveError] = useState<string | null>(null)

  const activeRef = useRef(true)
  // Increments whenever the quiz changes, so a late save cannot overwrite the
  // state of a new quiz.
  const saveRequestRef = useRef(0)

  useEffect(() => {
    activeRef.current = true

    listDocuments()
      .then((next) => {
        if (activeRef.current) setDocuments(next)
      })
      .catch((error) => {
        console.error('Could not load documents for exam prep:', error)
        if (!activeRef.current) return
        setDocuments([])
        setDocumentsError(
          'Could not load your documents. You can still build a quiz from a topic.',
        )
      })

    return () => {
      activeRef.current = false
    }
  }, [])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleGenerate = (input: CreateQuizInput) => {
    if (generating) return

    setGenerating(true)
    setGenerationError(null)

    void (async () => {
      try {
        const created = await generateExamQuiz(input)
        if (!activeRef.current) return

        saveRequestRef.current += 1
        setQuiz(created)
        setAnswers({})
        setResult(null)
        setSaveState('idle')
        setSaveError(null)
        setStage('plan')
        scrollToTop()
      } catch (error) {
        console.error('Could not generate a quiz:', error)
        if (activeRef.current) {
          setGenerationError(
            error instanceof Error
              ? error.message
              : 'Could not build a revision plan.',
          )
        }
      } finally {
        if (activeRef.current) setGenerating(false)
      }
    })()
  }

  const runSave = (
    quizAtSubmit: QuizRecord,
    answersAtSubmit: Record<string, number>,
  ) => {
    const requestId = saveRequestRef.current + 1
    saveRequestRef.current = requestId

    const payload = quizAtSubmit.questions.flatMap((question) => {
      const selectedIndex = answersAtSubmit[question.id]
      return selectedIndex === undefined
        ? []
        : [{ questionId: question.id, selectedIndex }]
    })

    if (payload.length === 0) return

    setSaveState('saving')
    setSaveError(null)

    void saveQuizProgress(quizAtSubmit.id, payload)
      .then(() => {
        if (!activeRef.current || saveRequestRef.current !== requestId) return
        setSaveState('saved')
      })
      .catch((error) => {
        console.error('Could not save quiz progress:', error)
        if (!activeRef.current || saveRequestRef.current !== requestId) return
        setSaveState('error')
        setSaveError(
          error instanceof Error ? error.message : 'Could not save your progress.',
        )
      })
  }

  const handleStartQuiz = () => {
    if (!quiz) return
    saveRequestRef.current += 1
    setAnswers({})
    setResult(null)
    setSaveState('idle')
    setSaveError(null)
    setStage('quiz')
    scrollToTop()
  }

  const handleSelect = (questionId: string, optionIndex: number) => {
    setAnswers((current) => ({ ...current, [questionId]: optionIndex }))
  }

  const handleSubmit = () => {
    if (!quiz) return

    const nextResult = gradeQuiz(quiz.questions, answers)
    setResult(nextResult)
    setStage('results')
    scrollToTop()
    runSave(quiz, answers)
  }

  const handleRetake = () => {
    if (!quiz) return
    saveRequestRef.current += 1
    setAnswers({})
    setResult(null)
    setSaveState('idle')
    setSaveError(null)
    setStage('quiz')
    scrollToTop()
  }

  const handleNewQuiz = () => {
    saveRequestRef.current += 1
    setQuiz(null)
    setAnswers({})
    setResult(null)
    setSaveState('idle')
    setSaveError(null)
    setGenerationError(null)
    setStage('setup')
    scrollToTop()
  }

  const stageIndex = stageSteps.findIndex((step) => step.id === stage)

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-violet-700">
            <Sparkles size={13} />
            Exam Prep
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 text-balance sm:text-4xl">
            Turn your notes into a revision plan.
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
            Pick a document or a topic. The planner extracts the key ideas, builds a
            short plan and writes a practice quiz. Every attempt updates your mastery
            per topic.
          </p>
        </div>

        {stage !== 'setup' && (
          <ol className="flex flex-wrap items-center gap-1.5" aria-label="Exam prep steps">
            {stageSteps.map((step, index) => {
              const active = step.id === stage
              const complete = index < stageIndex
              return (
                <li key={step.id}>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                      active
                        ? 'bg-violet-600 text-white'
                        : complete
                          ? 'bg-violet-100 text-violet-700'
                          : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {String(index + 1).padStart(2, '0')} {step.label}
                  </span>
                </li>
              )
            })}
          </ol>
        )}
      </div>

      <div className="mt-8">
        {stage === 'setup' && (
          <ExamSetup
            documents={documents ?? []}
            documentsLoading={documents === null}
            documentsError={documentsError}
            isDemo={isDemo}
            generating={generating}
            error={generationError}
            onGenerate={handleGenerate}
          />
        )}

        {stage === 'plan' && quiz && (
          <RevisionPlan
            quiz={quiz}
            isDemo={isDemo}
            onStartQuiz={handleStartQuiz}
            onRestart={handleNewQuiz}
          />
        )}

        {stage === 'quiz' && quiz && (
          <QuizRunner
            key={quiz.id}
            quiz={quiz}
            answers={answers}
            onSelect={handleSelect}
            onSubmit={handleSubmit}
          />
        )}

        {stage === 'results' && quiz && result && (
          <QuizResults
            quiz={quiz}
            answers={answers}
            result={result}
            saveState={saveState === 'idle' ? 'saving' : saveState}
            saveError={saveError}
            onRetrySave={() => runSave(quiz, answers)}
            onRetake={handleRetake}
            onNewQuiz={handleNewQuiz}
          />
        )}
      </div>
    </div>
  )
}
