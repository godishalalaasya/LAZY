import {
  AlertCircle,
  FileText,
  LoaderCircle,
  Sparkles,
  Target,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import {
  difficultyOptions,
  subjectTopics,
  subjects,
} from '../../data/subjects'
import type { DocumentSummary } from '../../types/document'
import type { CreateQuizInput } from '../../types/exam'
import type { Difficulty } from '../../types/lesson'

interface ExamSetupProps {
  documents: DocumentSummary[]
  documentsLoading: boolean
  documentsError: string | null
  isDemo: boolean
  generating: boolean
  error: string | null
  onGenerate: (input: CreateQuizInput) => void
}

const setupSchema = z
  .object({
    subject: z.string().min(1, 'Choose a subject'),
    topic: z.string().trim().max(120, 'Keep the focus under 120 characters'),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
    questionCount: z.number().int().min(3).max(10),
    documentId: z.string(),
  })
  .refine((value) => Boolean(value.documentId) || value.topic.length >= 3, {
    message: 'Choose a document or give the quiz a focus topic of at least 3 characters.',
    path: ['topic'],
  })
  .refine((value) => value.topic.length === 0 || value.topic.length >= 3, {
    message: 'Use at least 3 characters for the focus, or leave it blank.',
    path: ['topic'],
  })

const questionCounts = [5, 8, 10]

/** The first step of Exam Prep: choose a source, level and quiz length. */
export default function ExamSetup({
  documents,
  documentsLoading,
  documentsError,
  isDemo,
  generating,
  error,
  onGenerate,
}: ExamSetupProps) {
  const [subject, setSubject] = useState('Mathematics')
  const [topic, setTopic] = useState('')
  const [difficulty, setDifficulty] = useState<Difficulty>('beginner')
  const [questionCount, setQuestionCount] = useState(5)
  const [documentId, setDocumentId] = useState('')
  const [topicError, setTopicError] = useState<string | null>(null)

  const suggestions = subjectTopics[subject] ?? []
  const selectedDocument =
    documents.find((document) => document.id === documentId) ?? null

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (generating) return

    const result = setupSchema.safeParse({
      subject,
      topic,
      difficulty,
      questionCount,
      documentId,
    })

    if (!result.success) {
      const issue = result.error.issues.find((item) => item.path[0] === 'topic')
      setTopicError(issue?.message ?? 'Check the form and try again.')
      return
    }

    setTopicError(null)
    onGenerate({
      subject,
      difficulty,
      questionCount,
      ...(documentId ? { documentId } : {}),
      ...(result.data.topic ? { topic: result.data.topic } : {}),
    })
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
      >
        <fieldset>
          <legend className="text-sm font-bold text-slate-900">
            1. Choose your material
          </legend>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Pick an uploaded document and the planner will extract its topics. No
            document yet? A typed focus works too.
          </p>

          <label className="mt-4 block">
            <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <FileText size={12} />
              Study material
            </span>
            <select
              value={documentId}
              onChange={(event) => {
                setDocumentId(event.target.value)
                setTopicError(null)
              }}
              disabled={documentsLoading || generating}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100 disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="">No document — use a topic</option>
              {documents.map((document) => (
                <option key={document.id} value={document.id}>
                  {document.filename} ({document.pageCount}{' '}
                  {document.pageCount === 1 ? 'page' : 'pages'})
                </option>
              ))}
            </select>
          </label>

          {documentsLoading && (
            <p className="mt-2 text-[11px] text-slate-400">Loading your documents…</p>
          )}

          {documentsError && (
            <p className="mt-2 text-[11px] leading-relaxed text-amber-700">
              {documentsError}
            </p>
          )}

          {!documentsLoading && documents.length === 0 && !documentsError && (
            <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
              Your library is empty. You can still build a quiz from a topic, or{' '}
              <Link
                to="/documents"
                className="font-semibold text-violet-700 underline-offset-2 hover:underline"
              >
                upload a PDF or photo
              </Link>
              .
            </p>
          )}

          {selectedDocument && (
            <div className="mt-3 rounded-xl border border-violet-200 bg-violet-50/70 p-3 text-xs leading-relaxed text-violet-900">
              <span className="font-semibold">{selectedDocument.filename}</span> will
              be read in the background. The quiz uses sampled pages only; your file
              is never sent to the AI in full.
            </div>
          )}
        </fieldset>

        <div className="my-7 h-px bg-slate-100" />

        <fieldset>
          <legend className="text-sm font-bold text-slate-900">
            2. Set the focus
          </legend>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                Subject
              </span>
              <select
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                disabled={generating}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100 disabled:bg-slate-50"
              >
                {subjects.map((subjectName) => (
                  <option key={subjectName} value={subjectName}>
                    {subjectName}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                Starting level
              </span>
              <select
                value={difficulty}
                onChange={(event) => setDifficulty(event.target.value as Difficulty)}
                disabled={generating}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100 disabled:bg-slate-50"
              >
                {difficultyOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label} — {option.description}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="mt-4 block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">
              Focus topic {selectedDocument ? '(optional)' : ''}
            </span>
            <input
              value={topic}
              onChange={(event) => {
                setTopic(event.target.value)
                if (topicError) setTopicError(null)
              }}
              disabled={generating}
              maxLength={120}
              placeholder={
                selectedDocument
                  ? 'e.g. Chapters 3–5, or leave blank for the whole document'
                  : 'e.g. Photosynthesis for Paper 2'
              }
              aria-invalid={Boolean(topicError)}
              aria-describedby={topicError ? 'exam-topic-error' : undefined}
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-2 disabled:bg-slate-50 ${
                topicError
                  ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
                  : 'border-slate-200 focus:border-violet-400 focus:ring-violet-100'
              }`}
            />
            {topicError ? (
              <span id="exam-topic-error" className="mt-1.5 block text-xs text-rose-600">
                {topicError}
              </span>
            ) : (
              <span className="mt-1.5 block text-[11px] text-slate-400">
                {selectedDocument
                  ? 'Leave this blank to revise the whole document.'
                  : 'A specific topic gives sharper questions than a whole subject.'}
              </span>
            )}
          </label>

          {!selectedDocument && suggestions.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-400">
                Suggestions
              </span>
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setTopic(suggestion)
                    setTopicError(null)
                  }}
                  disabled={generating}
                  className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
        </fieldset>

        <div className="my-7 h-px bg-slate-100" />

        <fieldset>
          <legend className="text-sm font-bold text-slate-900">
            3. Pick the quiz length
          </legend>
          <p className="mt-1 text-xs text-slate-500">
            A shorter quiz is quicker to review; ten questions give a clearer
            mastery signal.
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {questionCounts.map((count) => {
              const selected = questionCount === count
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => setQuestionCount(count)}
                  disabled={generating}
                  aria-pressed={selected}
                  className={`rounded-xl border px-3 py-3 text-center transition disabled:opacity-60 ${
                    selected
                      ? 'border-violet-600 bg-violet-600 text-white shadow-lg shadow-violet-600/20'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-violet-300 hover:bg-violet-50'
                  }`}
                >
                  <span className="block font-display text-lg font-bold">{count}</span>
                  <span
                    className={`mt-0.5 block text-[10px] font-semibold uppercase tracking-wide ${
                      selected ? 'text-violet-100' : 'text-slate-400'
                    }`}
                  >
                    questions
                  </span>
                </button>
              )
            })}
          </div>
        </fieldset>

        {error && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-700"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
          >
            {generating ? (
              <>
                <LoaderCircle size={16} className="animate-spin" />
                Reading and planning…
              </>
            ) : (
              <>
                Build revision plan
                <Sparkles size={16} />
              </>
            )}
          </button>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold text-slate-500 transition hover:text-slate-800"
          >
            Cancel
          </Link>
        </div>

        {generating && (
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Gemini is extracting topics, writing a plan and checking every question.
            This usually takes 15–40 seconds.
          </p>
        )}
      </form>

      <aside className="space-y-4">
        <div className="relative overflow-hidden rounded-3xl bg-slate-950 p-6 text-white shadow-xl shadow-slate-950/10 sm:p-7">
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-violet-500/25 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-violet-300">
              <Target size={12} />
              What you get
            </span>

            <h3 className="mt-4 font-display text-xl font-bold">
              A plan, a quiz and a mastery signal.
            </h3>

            <ol className="mt-6 space-y-4">
              {[
                {
                  title: 'Key topics',
                  text: 'Chapters and ideas pulled from your material, ranked by priority.',
                },
                {
                  title: 'A short revision plan',
                  text: 'Three to five focused sessions with concrete tasks.',
                },
                {
                  title: 'A fair practice quiz',
                  text: 'Multiple-choice questions with explanations and per-topic scoring.',
                },
                {
                  title: 'Progress that follows you',
                  text: 'Each attempt moves the mastery bars on your Progress page.',
                },
              ].map((item, index) => (
                <li key={item.title} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold text-violet-300">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-white">
                      {item.title}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-slate-400">
                      {item.text}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
            {isDemo ? 'Demo mode' : 'How the material is used'}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-amber-900/80">
            {isDemo
              ? 'This fallback uses a short built-in quiz about revision skills. Add your Supabase URL and anon key to generate questions from your own PDFs with Gemini.'
              : 'Only a small sample of pages is sent to Gemini. The rest of the file stays in your private Storage bucket, and every question is checked before it is saved.'}
          </p>
        </div>
      </aside>
    </div>
  )
}
