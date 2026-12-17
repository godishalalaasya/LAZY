import {
  AlertCircle,
  ArrowLeft,
  GraduationCap,
  LoaderCircle,
  MessageCircle,
  PencilRuler,
  Sparkles,
  Square,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import ChatPanel from '../components/lesson/ChatPanel'
import OfflineBanner from '../components/OfflineBanner'
import WhiteboardPanel from '../components/lesson/WhiteboardPanel'
import type { CheckpointAction } from '../components/lesson/CheckpointCard'
import { useTutorVoice } from '../hooks/useTutorVoice'
import { buildTutorReply } from '../data/mockLessons'
import { buildDemoDocumentReply } from '../lib/demoDocumentReply'
import { toSourceReferences } from '../lib/documentSources'
import { buildDemoHint, evaluateDemoAnswer } from '../lib/demoTeaching'
import { formatEvaluationMessage } from '../lib/checkpointMessage'
import {
  appendMessage,
  loadLesson,
  saveLessonProgress,
} from '../services/lessonService'
import { retrieveDocumentContext, listDocuments } from '../services/documentService'
import {
  evaluateAnswer,
  generateHint,
  generateTutorReply,
} from '../services/aiService'
import type { DocumentSummary } from '../types/document'
import type {
  AnswerEvaluation,
  AnswerEvaluationState,
  LessonDetail,
  SourceReference,
} from '../types/lesson'

type WorkspaceTab = 'board' | 'chat'
type LoadStatus = 'loading' | 'ready' | 'missing' | 'error'

/** Small helper so the mock tutor can "think" for a moment. */
function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds))
}

export default function LessonWorkspace() {
  const { lessonId = '' } = useParams()
  const navigate = useNavigate()
  const { isDemo } = useAuth()

  const [lesson, setLesson] = useState<LessonDetail | null>(null)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [loadError, setLoadError] = useState('')
  const [saveError, setSaveError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('board')
  const [unread, setUnread] = useState(false)
  const [pending, setPending] = useState(false)
  const [focusKey, setFocusKey] = useState(0)
  // Highest step reached in this visit. The history drawer uses it so that
  // going backwards does not make later steps look unvisited.
  const [highestStepSeen, setHighestStepSeen] = useState(1)

  // Phase 7: documents the tutor can answer from.
  const [documents, setDocuments] = useState<DocumentSummary[]>([])
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(null)

  // Phase 5 checkpoint state. Feedback always belongs to one step, so every
  // navigation clears it instead of letting it appear under the wrong idea.
  const [evaluation, setEvaluation] = useState<AnswerEvaluationState | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const [checkpointPending, setCheckpointPending] = useState<CheckpointAction | null>(
    null,
  )
  const [checkpointError, setCheckpointError] = useState<string | null>(null)

  const lessonRef = useRef<LessonDetail | null>(null)
  const activeTabRef = useRef<WorkspaceTab>('board')
  // Increments for each hint/evaluation request so a late reply cannot clear a
  // newer request's loading state or land on another step.
  const checkpointRequestRef = useRef(0)

  // Phase 8: spoken replies, push-to-talk and the stop/interrupt control.
  const voice = useTutorVoice()

  // Load once per lesson (and again if the student presses "Try again").
  useEffect(() => {
    let active = true

    setStatus('loading')
    setLesson(null)
    lessonRef.current = null
    setLoadError('')
    setSaveError(null)
    setPending(false)
    setEvaluation(null)
    setHint(null)
    setCheckpointPending(null)
    setCheckpointError(null)
    setHighestStepSeen(1)
    checkpointRequestRef.current += 1

    loadLesson(lessonId)
      .then((loaded) => {
        if (!active) return
        if (!loaded) {
          setStatus('missing')
          return
        }

        lessonRef.current = loaded
        setLesson(loaded)
        setHighestStepSeen(loaded.currentStep)
        setStatus('ready')
      })
      .catch((error) => {
        if (!active) return
        console.error('Could not open lesson:', error)
        setLoadError(
          error instanceof Error ? error.message : 'Could not open this lesson.',
        )
        setStatus('error')
      })

    return () => {
      active = false
    }
  }, [lessonId, reloadKey])

  // Load the document library once. If this fails, the lesson still works; the
  // chat simply offers no document picker.
  useEffect(() => {
    let active = true

    listDocuments()
      .then((next) => {
        if (!active) return
        setDocuments(next)
        setSelectedDocumentId((current) =>
          current && next.some((document) => document.id === current) ? current : null,
        )
      })
      .catch((error) => {
        console.warn('Could not load documents for this lesson:', error)
      })

    return () => {
      active = false
    }
  }, [])

  /** Update the screen; the database is written separately. */
  const applyLesson = (next: LessonDetail) => {
    lessonRef.current = next
    setLesson(next)
  }

  const goToStep = (stepNumber: number) => {
    const current = lessonRef.current
    if (!current) return
    if (stepNumber < 1 || stepNumber > current.steps.length) return

    // Moving on interrupts whatever the tutor was saying.
    voice.stop()

    const next: LessonDetail = { ...current, currentStep: stepNumber }
    applyLesson(next)
    setHighestStepSeen((highest) => Math.max(highest, stepNumber))

    // Checkpoint feedback and hints are per step.
    setEvaluation(null)
    setHint(null)
    setCheckpointError(null)

    // Optimistic UI: the whiteboard moves instantly, then we save.
    saveLessonProgress(next)
      .then(() => setSaveError(null))
      .catch((error) => {
        console.error('Could not save progress:', error)
        setSaveError(
          error instanceof Error ? error.message : 'Could not save your progress.',
        )
      })
  }

  const selectTab = (tab: WorkspaceTab) => {
    activeTabRef.current = tab
    setActiveTab(tab)
    if (tab === 'chat') setUnread(false)
  }

  const discussInChat = () => {
    selectTab('chat')
    setFocusKey((key) => key + 1)
  }

  /**
   * Save the checkpoint exchange as two ordinary chat messages.
   *
   * The next tutor call reads recent messages, so it will know what the
   * student answered and what the evaluator said. A save failure must not hide
   * the feedback already on screen, so it only shows the dismissible banner.
   */
  const recordCheckpointExchange = async (
    targetLessonId: string,
    answer: string,
    result: AnswerEvaluation,
  ) => {
    try {
      const studentMessage = await appendMessage(targetLessonId, 'student', answer)
      const tutorMessage = await appendMessage(
        targetLessonId,
        'tutor',
        formatEvaluationMessage(result),
      )
      const current = lessonRef.current

      if (!current || current.id !== targetLessonId) return

      applyLesson({
        ...current,
        messages: [...current.messages, studentMessage, tutorMessage],
      })

      if (activeTabRef.current !== 'chat') setUnread(true)
    } catch (error) {
      console.error('Could not save checkpoint feedback:', error)
      setSaveError('Your answer was checked, but the chat history could not be saved.')
    }
  }

  /** Ask the Hint Generator for one nudge on the current checkpoint. */
  const getHint = () => {
    if (checkpointPending) return

    const current = lessonRef.current
    if (!current) return

    // Asking for a hint interrupts the previous spoken reply.
    voice.stop()

    const stepNumber = current.currentStep
    const lessonIdAtRequest = current.id
    const requestId = checkpointRequestRef.current + 1
    checkpointRequestRef.current = requestId

    setCheckpointPending('hint')
    setCheckpointError(null)

    void (async () => {
      try {
        let text: string

        if (isDemo) {
          await wait(700)
          text = buildDemoHint(current, stepNumber)
        } else {
          text = await generateHint(lessonIdAtRequest, stepNumber)
        }

        const latest = lessonRef.current
        if (
          !latest ||
          latest.id !== lessonIdAtRequest ||
          latest.currentStep !== stepNumber
        ) {
          return
        }

        setHint(text)
        // Reading the hint aloud keeps eyes on the whiteboard.
        voice.speak(text)
      } catch (error) {
        console.error('Could not get a hint:', error)
        if (lessonRef.current?.id === lessonIdAtRequest) {
          setCheckpointError(
            error instanceof Error ? error.message : 'Could not get a hint.',
          )
        }
      } finally {
        if (checkpointRequestRef.current === requestId) {
          setCheckpointPending(null)
        }
      }
    })()
  }

  /** Send the current checkpoint answer to the Question Evaluator. */
  const checkAnswer = (answer: string) => {
    if (checkpointPending) return

    const current = lessonRef.current
    if (!current) return

    // Checking an answer interrupts the previous spoken reply.
    voice.stop()

    const stepNumber = current.currentStep
    const step = current.steps[stepNumber - 1]
    if (!step?.checkpointQuestion) return

    const lessonIdAtCheck = current.id
    const requestId = checkpointRequestRef.current + 1
    checkpointRequestRef.current = requestId

    setCheckpointPending('evaluate')
    setCheckpointError(null)

    void (async () => {
      try {
        let result: AnswerEvaluation

        if (isDemo) {
          await wait(800)
          result = evaluateDemoAnswer(current, stepNumber, answer)
        } else {
          result = await evaluateAnswer(lessonIdAtCheck, stepNumber, answer)
        }

        const latest = lessonRef.current
        if (
          !latest ||
          latest.id !== lessonIdAtCheck ||
          latest.currentStep !== stepNumber
        ) {
          return
        }

        setEvaluation({ ...result, stepNumber })
        // The evaluator's own hint replaces any hint requested earlier.
        setHint(null)
        // Speak the verdict so the student can stay on the whiteboard.
        voice.speak(formatEvaluationMessage(result))
        void recordCheckpointExchange(lessonIdAtCheck, answer, result)
      } catch (error) {
        console.error('Could not check answer:', error)
        if (lessonRef.current?.id === lessonIdAtCheck) {
          setCheckpointError(
            error instanceof Error ? error.message : 'Could not check that answer.',
          )
        }
      } finally {
        if (checkpointRequestRef.current === requestId) {
          setCheckpointPending(null)
        }
      }
    })()
  }

  const sendMessage = (content: string) => {
    if (pending) return

    const current = lessonRef.current
    if (!current) return

    // A new question interrupts the previous answer.
    voice.stop()

    // Remember which lesson this message belongs to. If the student navigates
    // to another lesson mid-reply, the late result must not touch the new page.
    const lessonIdAtSend = current.id

    setPending(true)
    setSaveError(null)

    void (async () => {
      try {
        const studentMessage = await appendMessage(lessonIdAtSend, 'student', content)
        const afterStudent = lessonRef.current

        if (afterStudent && afterStudent.id === lessonIdAtSend) {
          applyLesson({
            ...afterStudent,
            messages: [...afterStudent.messages, studentMessage],
          })
        }

        // Generate the tutor's reply: Gemini when configured, mock in demo mode.
        const latest = lessonRef.current
        if (!latest || latest.id !== lessonIdAtSend) return

        let reply: string
        let sources: SourceReference[] = []

        if (isDemo) {
          // A short pause makes the mock tutor feel like it is thinking.
          await wait(900)
          const afterWait = lessonRef.current
          if (!afterWait || afterWait.id !== lessonIdAtSend) return
          reply = buildTutorReply(afterWait, content)

          // Demo mode has no Edge Function, so retrieve pages locally.
          if (selectedDocumentId) {
            const context = await retrieveDocumentContext(selectedDocumentId, content)
            if (context) {
              reply = buildDemoDocumentReply(reply, context)
              sources = toSourceReferences(context.passages)
            }
          }
        } else {
          // The Edge Function loads the lesson and recent chat with RLS, then
          // asks Gemini to write the next teaching reply. When a document is
          // selected it also retrieves the best-matching pages and cites them.
          const result = await generateTutorReply(
            lessonIdAtSend,
            content,
            selectedDocumentId ?? undefined,
          )
          reply = result.reply
          sources = result.sources
        }

        const tutorMessage = await appendMessage(lessonIdAtSend, 'tutor', reply, sources)
        const afterReply = lessonRef.current

        if (!afterReply || afterReply.id !== lessonIdAtSend) return

        applyLesson({
          ...afterReply,
          messages: [...afterReply.messages, tutorMessage],
        })

        // Phase 8: read the reply aloud when spoken replies are on. The stop
        // button, the microphone or any new message interrupts it.
        voice.speak(reply)

        if (activeTabRef.current !== 'chat') setUnread(true)
      } catch (error) {
        console.error('Could not send message:', error)
        setSaveError(
          error instanceof Error ? error.message : 'Could not send that message.',
        )
      } finally {
        setPending(false)
      }
    })()
  }

  if (status === 'loading') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-canvas text-slate-500">
        <LoaderCircle size={24} className="animate-spin text-emerald-600" />
        <p className="text-sm font-medium">Opening your lesson…</p>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 shadow-sm">
          <AlertCircle size={26} />
        </span>
        <h1 className="mt-5 font-display text-2xl font-bold text-slate-950">
          We could not open this lesson
        </h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">{loadError}</p>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
        >
          Try again
        </button>
        <Link
          to="/dashboard"
          className="mt-3 text-sm font-semibold text-slate-500 transition hover:text-slate-800"
        >
          Back to dashboard
        </Link>
      </div>
    )
  }

  if (status === 'missing' || !lesson) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm ring-1 ring-slate-200">
          <GraduationCap size={26} />
        </span>
        <h1 className="mt-5 font-display text-2xl font-bold text-slate-950">
          We could not find that lesson
        </h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
          {isDemo
            ? 'Demo lessons live in this browser tab, so they disappear when the tab closes. Start a new lesson to try again.'
            : 'This lesson is not in your account. It may have been deleted, or the link belongs to a different student.'}
        </p>
        <Link
          to="/lessons/new"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
        >
          Create a lesson
          <Sparkles size={15} />
        </Link>
        <Link
          to="/dashboard"
          className="mt-3 text-sm font-semibold text-slate-500 transition hover:text-slate-800"
        >
          Back to dashboard
        </Link>
      </div>
    )
  }

  const totalSteps = lesson.steps.length
  const step = lesson.steps[lesson.currentStep - 1] ?? lesson.steps[0]
  const progress = Math.round((step.step / totalSteps) * 100)

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-canvas">
      <header className="shrink-0 border-b border-slate-200 bg-white pt-safe pl-safe pr-safe">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
          <Link
            to="/dashboard"
            aria-label="Back to dashboard"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <ArrowLeft size={17} />
          </Link>

          <Link
            to="/"
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-sm sm:flex"
            aria-label="Study.AI home"
          >
            <GraduationCap size={18} strokeWidth={2.2} />
          </Link>

          <div className="min-w-0">
            <p className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400 sm:block">
              Study.AI lesson
            </p>
            <h1 className="truncate font-display text-sm font-bold text-slate-900 sm:text-base">
              {lesson.title}
            </h1>
          </div>

          <div className="ml-auto flex items-center gap-3">
            <div className="hidden md:block">
              <div className="flex items-center justify-between gap-6 text-[11px] font-semibold">
                <span className="text-slate-500">
                  Step {step.step} of {totalSteps}
                </span>
                <span className="text-emerald-700">{progress}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-32 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <span className="text-xs font-semibold text-slate-500 md:hidden">
              {step.step}/{totalSteps}
            </span>

            {voice.speaking && (
              <button
                type="button"
                onClick={voice.stop}
                aria-label="Stop spoken reply"
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <Square size={11} fill="currentColor" />
                <span className="hidden sm:inline">Stop voice</span>
              </button>
            )}

            <Link
              to="/dashboard"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 sm:text-sm"
            >
              Exit
            </Link>
          </div>
        </div>

        <div className="h-1 bg-slate-100 md:hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      <OfflineBanner />

      {saveError && (
        <div
          role="alert"
          className="flex shrink-0 items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs leading-relaxed text-amber-900 sm:px-6"
        >
          <AlertCircle size={14} className="shrink-0" />
          <span className="flex-1">{saveError}</span>
          <button
            type="button"
            onClick={() => setSaveError(null)}
            aria-label="Dismiss save warning"
            className="shrink-0 rounded-md p-1 text-amber-700 transition hover:bg-amber-100"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div
        role="tablist"
        aria-label="Lesson panels"
        className="flex shrink-0 border-b border-slate-200 bg-white lg:hidden"
      >
        <button
          type="button"
          role="tab"
          id="workspace-board-tab"
          aria-controls="workspace-board-panel"
          aria-selected={activeTab === 'board'}
          onClick={() => selectTab('board')}
          className={`flex flex-1 items-center justify-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
            activeTab === 'board'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-700'
          }`}
        >
          <PencilRuler size={16} />
          Whiteboard
        </button>
        <button
          type="button"
          role="tab"
          id="workspace-chat-tab"
          aria-controls="workspace-chat-panel"
          aria-selected={activeTab === 'chat'}
          onClick={() => selectTab('chat')}
          className={`relative flex flex-1 items-center justify-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
            activeTab === 'chat'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-700'
          }`}
        >
          <MessageCircle size={16} />
          Tutor chat
          {unread && (
            <span
              className="absolute right-5 top-3 h-2 w-2 rounded-full bg-emerald-500"
              aria-label="New reply"
            />
          )}
        </button>
      </div>

      <main className="flex min-h-0 flex-1 overflow-hidden">
        <section
          id="workspace-board-panel"
          role="tabpanel"
          aria-labelledby="workspace-board-tab"
          className={`${
            activeTab === 'board' ? 'flex' : 'hidden'
          } min-h-0 min-w-0 flex-1 lg:flex`}
        >
          <WhiteboardPanel
            lesson={lesson}
            step={step}
            highestStepSeen={highestStepSeen}
            evaluation={evaluation}
            hint={hint}
            checkpointPending={checkpointPending}
            checkpointError={checkpointError}
            onCheckAnswer={checkAnswer}
            onHint={getHint}
            onContinue={() => {
              if (step.step < totalSteps) goToStep(step.step + 1)
              else navigate('/dashboard')
            }}
            onPrevious={() => goToStep(step.step - 1)}
            onNext={() => goToStep(step.step + 1)}
            onGoToStep={goToStep}
            onDiscuss={discussInChat}
          />
        </section>

        <aside
          id="workspace-chat-panel"
          role="tabpanel"
          aria-labelledby="workspace-chat-tab"
          className={`${
            activeTab === 'chat' ? 'flex' : 'hidden'
          } min-h-0 w-full flex-col border-slate-200 bg-white lg:flex lg:w-[380px] lg:border-l xl:w-[420px]`}
        >
          <ChatPanel
            messages={lesson.messages}
            pending={pending}
            onSend={sendMessage}
            focusKey={focusKey}
            active={activeTab === 'chat'}
            documents={documents}
            selectedDocumentId={selectedDocumentId}
            onSelectDocument={setSelectedDocumentId}
            voiceRepliesEnabled={voice.enabled}
            voiceRepliesSupported={voice.supported}
            speaking={voice.speaking}
            onToggleVoiceReplies={voice.toggleEnabled}
            onStopSpeaking={voice.stop}
            onSpeakMessage={voice.speakNow}
          />
        </aside>
      </main>
    </div>
  )
}
