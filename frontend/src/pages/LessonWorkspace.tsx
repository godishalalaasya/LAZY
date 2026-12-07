import {
  ArrowLeft,
  GraduationCap,
  MessageCircle,
  PencilRuler,
  Sparkles,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ChatPanel from '../components/lesson/ChatPanel'
import WhiteboardPanel from '../components/lesson/WhiteboardPanel'
import { buildTutorReply, createChatMessage } from '../data/mockLessons'
import { loadLesson, saveLesson } from '../lib/lessonStore'
import type { LessonDetail } from '../types/lesson'

type WorkspaceTab = 'board' | 'chat'

export default function LessonWorkspace() {
  const { lessonId = '' } = useParams()
  const [lesson, setLesson] = useState<LessonDetail | null>(() => loadLesson(lessonId))
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('board')
  const [unread, setUnread] = useState(false)
  const [pending, setPending] = useState(false)
  const [focusKey, setFocusKey] = useState(0)

  const lessonRef = useRef(lesson)
  const activeTabRef = useRef<WorkspaceTab>('board')
  const replyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (replyTimer.current) clearTimeout(replyTimer.current)
    }
  }, [])

  if (!lesson) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm ring-1 ring-slate-200">
          <GraduationCap size={26} />
        </span>
        <h1 className="mt-5 font-display text-2xl font-bold text-slate-950">
          We could not find that lesson
        </h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
          This link does not match one of your saved lessons. It may have been cleared
          when the tab closed — start a new lesson and it will appear on your dashboard.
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

  const applyLesson = (next: LessonDetail) => {
    lessonRef.current = next
    setLesson(next)
    saveLesson(next)
  }

  const goToStep = (stepNumber: number) => {
    if (stepNumber < 1 || stepNumber > totalSteps) return
    applyLesson({ ...lesson, currentStep: stepNumber })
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

  const sendMessage = (content: string) => {
    if (pending) return

    const current = lessonRef.current
    if (!current) return

    const studentMessage = createChatMessage('student', content)
    const withStudentMessage: LessonDetail = {
      ...current,
      messages: [...current.messages, studentMessage],
    }

    applyLesson(withStudentMessage)
    setPending(true)

    // A short pause makes the mock tutor feel like it is thinking.
    replyTimer.current = setTimeout(() => {
      const latest = lessonRef.current
      if (!latest) return

      const reply = buildTutorReply(latest, content)
      const withReply: LessonDetail = {
        ...latest,
        messages: [...latest.messages, createChatMessage('tutor', reply)],
      }

      applyLesson(withReply)
      setPending(false)

      if (activeTabRef.current !== 'chat') setUnread(true)
    }, 900)
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-canvas">
      <header className="shrink-0 border-b border-slate-200 bg-white">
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
          />
        </aside>
      </main>
    </div>
  )
}
