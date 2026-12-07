import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  GraduationCap,
  LoaderCircle,
  Sparkles,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { useAuth } from '../context/useAuth'
import { learningModes } from '../data/mock'
import { createLesson } from '../services/lessonService'
import type { Difficulty, LearningMode } from '../types/lesson'

const lessonSchema = z.object({
  subject: z.string().min(1, 'Choose a subject'),
  topic: z
    .string()
    .trim()
    .min(3, 'Give your topic at least 3 characters')
    .max(80, 'Keep the topic under 80 characters'),
  mode: z.enum(['topic', 'homework', 'exam']),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
})

const subjectTopics: Record<string, string[]> = {
  Mathematics: ['Double Integration', 'Quadratic Equations', 'Trigonometry'],
  Physics: ["Newton's Laws", 'Projectile Motion', 'Electric Circuits'],
  Biology: ['Photosynthesis', 'Cell Division', 'The Immune System'],
  Chemistry: ['Chemical Bonding', 'Acids and Bases', 'Organic Reactions'],
  English: ['Essay Structure', 'Poetry Analysis', 'Macbeth'],
  'Computer Science': ['Recursion', 'Big-O Notation', 'React State'],
}

const subjects = Object.keys(subjectTopics)

const difficultyOptions: {
  value: Difficulty
  label: string
  description: string
}[] = [
  {
    value: 'beginner',
    label: 'Beginner',
    description: 'Start from the basics',
  },
  {
    value: 'intermediate',
    label: 'Intermediate',
    description: 'Some prior knowledge',
  },
  {
    value: 'advanced',
    label: 'Advanced',
    description: 'Exam-level depth',
  },
]

const modeStyles: Record<
  LearningMode,
  { selected: string; icon: string; check: string }
> = {
  topic: {
    selected: 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500',
    icon: 'bg-emerald-100 text-emerald-700',
    check: 'bg-emerald-600 text-white',
  },
  homework: {
    selected: 'border-amber-500 bg-amber-50/70 ring-1 ring-amber-500',
    icon: 'bg-amber-100 text-amber-700',
    check: 'bg-amber-500 text-white',
  },
  exam: {
    selected: 'border-violet-500 bg-violet-50/70 ring-1 ring-violet-500',
    icon: 'bg-violet-100 text-violet-700',
    check: 'bg-violet-600 text-white',
  },
}

const modeTips: Record<LearningMode, string> = {
  topic: 'Topic mode builds from prerequisites, so no prior knowledge is assumed.',
  homework:
    'Homework mode asks for your attempt first and gives hints rather than the answer.',
  exam: 'Exam Prep mode focuses on revision, practice questions and what to revisit.',
}

const howItWorks = [
  {
    title: 'A quick placement check',
    text: 'The tutor starts by working out what you already know.',
  },
  {
    title: 'Guided whiteboard steps',
    text: 'Each idea is explained in small pieces with an example on the board.',
  },
  {
    title: 'A checkpoint, not a lecture',
    text: 'You answer in the chat and get a hint if you get stuck.',
  },
  {
    title: 'Stop and resume anytime',
    text: 'Your current step is saved to your account as you go.',
  },
]

function isLearningMode(value: string | null): value is LearningMode {
  return value === 'topic' || value === 'homework' || value === 'exam'
}

export default function NewLesson() {
  const navigate = useNavigate()
  const { isDemo } = useAuth()
  const [searchParams] = useSearchParams()
  const requestedMode = searchParams.get('mode')

  const [mode, setMode] = useState<LearningMode>(
    isLearningMode(requestedMode) ? requestedMode : 'topic',
  )
  const [subject, setSubject] = useState('Mathematics')
  const [topic, setTopic] = useState('')
  const [difficulty, setDifficulty] = useState<Difficulty>('beginner')
  const [errors, setErrors] = useState<{ subject?: string; topic?: string }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const suggestions = subjectTopics[subject] ?? []

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    const result = lessonSchema.safeParse({ subject, topic, mode, difficulty })

    if (!result.success) {
      const fieldErrors: { subject?: string; topic?: string } = {}

      for (const issue of result.error.issues) {
        const field = issue.path[0]
        if (field === 'subject' || field === 'topic') {
          fieldErrors[field] = issue.message
        }
      }

      setErrors(fieldErrors)
      return
    }

    setErrors({})
    setFormError(null)
    setSubmitting(true)

    try {
      // Saves to Supabase (or the demo store) and returns the new lesson id.
      const lesson = await createLesson(result.data)
      navigate(`/lessons/${lesson.id}`)
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Could not create the lesson.',
      )
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-800"
      >
        <ArrowLeft size={14} />
        Back to dashboard
      </Link>

      <div className="mt-4 max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
          New lesson
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 text-balance sm:text-4xl">
          What do you want to understand?
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Pick a mode, name your topic and choose a starting level. The tutor takes it
          from there, one small step at a time.
        </p>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
        >
          {/* Mode */}
          <fieldset>
            <legend className="text-sm font-bold text-slate-900">
              1. Choose a learning mode
            </legend>
            <p className="mt-1 text-xs text-slate-500">
              One teaching engine, three different kinds of help.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {learningModes.map((learningMode) => {
                const Icon = learningMode.icon
                const selected = mode === learningMode.id
                const styles = modeStyles[learningMode.id]

                return (
                  <button
                    key={learningMode.id}
                    type="button"
                    onClick={() => setMode(learningMode.id)}
                    aria-pressed={selected}
                    className={`relative rounded-2xl border p-4 text-left transition ${
                      selected
                        ? styles.selected
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${styles.icon}`}
                    >
                      <Icon size={18} />
                    </span>
                    <span className="mt-3 block text-sm font-bold text-slate-900">
                      {learningMode.name}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-500">
                      {learningMode.tagline}
                    </span>
                    <span
                      className={`absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full border ${
                        selected
                          ? `border-transparent ${styles.check}`
                          : 'border-slate-200 bg-white text-transparent'
                      }`}
                    >
                      <Check size={12} strokeWidth={3} />
                    </span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          <div className="my-7 h-px bg-slate-100" />

          {/* Subject and topic */}
          <fieldset>
            <legend className="text-sm font-bold text-slate-900">
              2. Tell the tutor what to teach
            </legend>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Subject
                </span>
                <span className="relative block">
                  <select
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-9 text-sm text-slate-800 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                  >
                    {subjects.map((subjectName) => (
                      <option key={subjectName} value={subjectName}>
                        {subjectName}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={15}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </span>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Starting level
                </span>
                <span className="relative block">
                  <select
                    value={difficulty}
                    onChange={(event) =>
                      setDifficulty(event.target.value as Difficulty)
                    }
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-9 text-sm text-slate-800 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                  >
                    {difficultyOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label} — {option.description}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={15}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </span>
              </label>
            </div>

            <label className="mt-4 block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                Topic or question
              </span>
              <input
                value={topic}
                onChange={(event) => {
                  setTopic(event.target.value)
                  if (errors.topic) setErrors((current) => ({ ...current, topic: undefined }))
                }}
                placeholder={
                  mode === 'homework'
                    ? 'e.g. Solve 2x² + 5x − 3 = 0'
                    : mode === 'exam'
                      ? 'e.g. Photosynthesis for Paper 2'
                      : 'e.g. Double Integration'
                }
                aria-invalid={Boolean(errors.topic)}
                aria-describedby={errors.topic ? 'topic-error' : undefined}
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-2 ${
                  errors.topic
                    ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
                    : 'border-slate-200 focus:border-emerald-400 focus:ring-emerald-100'
                }`}
              />
              {errors.topic ? (
                <span id="topic-error" className="mt-1.5 block text-xs text-rose-600">
                  {errors.topic}
                </span>
              ) : (
                <span className="mt-1.5 block text-[11px] text-slate-400">
                  A specific topic works best — “integration by parts” beats “maths”.
                </span>
              )}
            </label>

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
                    setErrors((current) => ({ ...current, topic: undefined }))
                  }}
                  className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            {errors.subject && (
              <p className="mt-1.5 text-xs text-rose-600">{errors.subject}</p>
            )}
          </fieldset>

          <div className="my-7 h-px bg-slate-100" />

          {/* Difficulty */}
          <fieldset>
            <legend className="text-sm font-bold text-slate-900">
              3. Set the pace
            </legend>
            <p className="mt-1 text-xs text-slate-500">
              You can always ask for more detail or a slower explanation.
            </p>

            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {difficultyOptions.map((option) => {
                const selected = difficulty === option.value

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setDifficulty(option.value)}
                    aria-pressed={selected}
                    className={`rounded-xl border px-3.5 py-3 text-left transition ${
                      selected
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className="block text-sm font-semibold">{option.label}</span>
                    <span
                      className={`mt-0.5 block text-[11px] ${
                        selected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {option.description}
                    </span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          {formError && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-700"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              {formError}
            </div>
          )}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
            >
              {submitting ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  Planning your lesson…
                </>
              ) : (
                <>
                  Start lesson
                  <ArrowRight size={16} />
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

          {submitting && !isDemo && (
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              Gemini is planning your lesson and saving it to your account. This
              usually takes 10–30 seconds.
            </p>
          )}
        </form>

        <aside className="space-y-4">
          <div className="relative overflow-hidden rounded-3xl bg-slate-950 p-6 text-white shadow-xl shadow-slate-950/10 sm:p-7">
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-emerald-500/20 blur-3xl"
              aria-hidden="true"
            />

            <div className="relative">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-300">
                <Sparkles size={12} />
                Your lesson plan
              </span>

              <h3 className="mt-4 font-display text-xl font-bold">
                Small steps, checked as you go.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                This is how every Study.AI lesson runs, whichever mode you pick.
              </p>

              <ol className="mt-6 space-y-4">
                {howItWorks.map((item, index) => (
                  <li key={item.title} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold text-emerald-300">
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
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-800">
              <GraduationCap size={14} />
              {mode === 'homework'
                ? 'Homework mode'
                : mode === 'exam'
                  ? 'Exam Prep mode'
                  : 'Topic mode'}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-amber-900/80">
              {modeTips[mode]}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-700">
              {isDemo ? 'Demo mode' : 'Powered by Gemini'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {isDemo
                ? 'Lessons stay in this browser tab. Add your Supabase URL and anon key to frontend/.env to use real AI lessons.'
                : 'The Lesson Planner writes your steps. Chat replies use your recent conversation as context, and both are saved to your account.'}
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
