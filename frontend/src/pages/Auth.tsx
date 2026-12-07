import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  GraduationCap,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Sparkles,
  UserRound,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { useAuth } from '../context/useAuth'

/**
 * One page for both login and signup.
 * The route decides the mode: `/login` or `/signup`.
 */

interface AuthPageProps {
  mode: 'signin' | 'signup'
}

interface FormErrors {
  username?: string
  email?: string
  password?: string
  confirmPassword?: string
}

const emailField = z
  .string()
  .trim()
  .min(1, 'Enter your email address')
  .email('Enter a valid email address')

const passwordField = z
  .string()
  .min(6, 'Use at least 6 characters')
  .max(72, 'Keep your password under 72 characters')

const signInSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Enter your password'),
})

const signUpSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(2, 'Use at least 2 characters')
      .max(30, 'Keep your name under 30 characters'),
    email: emailField,
    password: passwordField,
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })

/** Turn Zod issues into one message per field. */
function collectFieldErrors(error: z.ZodError): FormErrors {
  const next: FormErrors = {}

  for (const issue of error.issues) {
    const field = issue.path[0]
    if (typeof field === 'string' && !(field in next)) {
      next[field as keyof FormErrors] = issue.message
    }
  }

  return next
}

const benefits = [
  'Lessons resume from the exact step you left',
  'Your chat history is saved to your account',
  'Row Level Security keeps your notes private',
]

export default function AuthPage({ mode }: AuthPageProps) {
  const isSignup = mode === 'signup'
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user, loading, isDemo, signIn, signUp } = useAuth()

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null)

  // Only allow internal paths, so `?next=` cannot send users off-site.
  const requestedNext = searchParams.get('next')
  const nextPath =
    requestedNext && requestedNext.startsWith('/') && !requestedNext.startsWith('//')
      ? requestedNext
      : '/dashboard'

  // Signed-in students do not need this page.
  useEffect(() => {
    if (!loading && user) navigate(nextPath, { replace: true })
  }, [loading, user, navigate, nextPath])

  function updateField(field: keyof FormErrors, value: string) {
    if (field === 'username') setUsername(value)
    if (field === 'email') setEmail(value)
    if (field === 'password') setPassword(value)
    if (field === 'confirmPassword') setConfirmPassword(value)

    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    if (isSignup) {
      const parsed = signUpSchema.safeParse({
        username,
        email,
        password,
        confirmPassword,
      })

      if (!parsed.success) {
        setErrors(collectFieldErrors(parsed.error))
        return
      }

      setSubmitting(true)
      try {
        const result = await signUp(parsed.data.email, parsed.data.password, parsed.data.username)
        if (result.needsEmailConfirmation) {
          setConfirmationEmail(parsed.data.email)
        } else {
          navigate(nextPath, { replace: true })
        }
      } catch (error) {
        setFormError(error instanceof Error ? error.message : 'Could not create your account.')
      } finally {
        setSubmitting(false)
      }
      return
    }

    const parsed = signInSchema.safeParse({ email, password })
    if (!parsed.success) {
      setErrors(collectFieldErrors(parsed.error))
      return
    }

    setSubmitting(true)
    try {
      await signIn(parsed.data.email, parsed.data.password)
      navigate(nextPath, { replace: true })
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not sign you in.')
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass = (field: keyof FormErrors) =>
    `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-2 ${
      errors[field]
        ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
        : 'border-slate-200 focus:border-emerald-400 focus:ring-emerald-100'
    }`

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-sm">
            <GraduationCap size={19} strokeWidth={2.2} />
          </span>
          <span className="font-display text-lg font-bold text-slate-900">Study.AI</span>
        </Link>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-800"
        >
          <ArrowLeft size={14} />
          Back to home
        </Link>
      </div>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 pb-12 sm:px-6">
        <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-950/5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          {/* Story panel (desktop only) */}
          <aside className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-8 text-white lg:flex">
            <div
              className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-emerald-500/25 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl"
              aria-hidden="true"
            />

            <div className="relative">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-300">
                <Sparkles size={12} />
                Your study account
              </span>

              <h1 className="mt-6 font-display text-3xl font-bold leading-tight text-balance">
                Pick up exactly where you stopped.
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                An account keeps your lessons, whiteboard steps and chat history in one
                place — on every device you sign in from.
              </p>

              <ul className="mt-8 space-y-3">
                {benefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2.5 text-sm text-slate-300">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    {benefit}
                  </li>
                ))}
              </ul>
            </div>

            <p className="relative mt-10 text-xs leading-relaxed text-slate-500">
              The Gemini API key never reaches your browser. AI calls will run in Supabase
              Edge Functions from Phase 4.
            </p>
          </aside>

          {/* Form panel */}
          <div className="p-6 sm:p-10">
            {confirmationEmail ? (
              <div className="flex h-full flex-col justify-center py-6">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <Mail size={22} />
                </span>
                <h2 className="mt-5 font-display text-2xl font-bold text-slate-950">
                  Check your inbox
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  We sent a confirmation link to{' '}
                  <span className="font-semibold text-slate-900">{confirmationEmail}</span>.
                  Click it, then come back and sign in.
                </p>
                <Link
                  to="/login"
                  className="mt-6 inline-flex w-fit items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
                >
                  Go to sign in
                  <ArrowRight size={16} />
                </Link>
                <p className="mt-4 text-xs text-slate-500">
                  No email? Check your spam folder, or allow a little time for delivery.
                </p>
              </div>
            ) : (
              <>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
                    {isSignup ? 'Create account' : 'Welcome back'}
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950">
                    {isSignup ? 'Start learning properly.' : 'Sign in to Study.AI'}
                  </h2>
                  <p className="mt-2 text-sm text-slate-600">
                    {isSignup
                      ? 'One account, every lesson saved.'
                      : 'Your lessons and progress are waiting.'}
                  </p>
                </div>

                {isDemo && (
                  <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-800">
                      <AlertCircle size={14} />
                      Demo mode
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-amber-900/80">
                      Supabase is not configured yet, so accounts are switched off. Add
                      your project URL and anon key to{' '}
                      <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                        frontend/.env
                      </code>{' '}
                      and restart the dev server.
                    </p>
                    <Link
                      to="/dashboard"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-400"
                    >
                      Explore in demo mode
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                  {isSignup && (
                    <label className="block">
                      <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                        <UserRound size={12} />
                        Display name
                      </span>
                      <input
                        value={username}
                        onChange={(event) => updateField('username', event.target.value)}
                        autoComplete="nickname"
                        placeholder="e.g. Alex"
                        aria-invalid={Boolean(errors.username)}
                        aria-describedby={errors.username ? 'username-error' : undefined}
                        className={inputClass('username')}
                      />
                      {errors.username && (
                        <span id="username-error" className="mt-1.5 block text-xs text-rose-600">
                          {errors.username}
                        </span>
                      )}
                    </label>
                  )}

                  <label className="block">
                    <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                      <Mail size={12} />
                      Email
                    </span>
                    <input
                      type="email"
                      value={email}
                      onChange={(event) => updateField('email', event.target.value)}
                      autoComplete="email"
                      placeholder="you@example.com"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'email-error' : undefined}
                      className={inputClass('email')}
                    />
                    {errors.email && (
                      <span id="email-error" className="mt-1.5 block text-xs text-rose-600">
                        {errors.email}
                      </span>
                    )}
                  </label>

                  <label className="block">
                    <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                      <LockKeyhole size={12} />
                      Password
                    </span>
                    <input
                      type="password"
                      value={password}
                      onChange={(event) => updateField('password', event.target.value)}
                      autoComplete={isSignup ? 'new-password' : 'current-password'}
                      placeholder={isSignup ? 'At least 6 characters' : 'Your password'}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={errors.password ? 'password-error' : undefined}
                      className={inputClass('password')}
                    />
                    {errors.password && (
                      <span id="password-error" className="mt-1.5 block text-xs text-rose-600">
                        {errors.password}
                      </span>
                    )}
                  </label>

                  {isSignup && (
                    <label className="block">
                      <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                        <LockKeyhole size={12} />
                        Confirm password
                      </span>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(event) => updateField('confirmPassword', event.target.value)}
                        autoComplete="new-password"
                        placeholder="Type it again"
                        aria-invalid={Boolean(errors.confirmPassword)}
                        aria-describedby={
                          errors.confirmPassword ? 'confirm-password-error' : undefined
                        }
                        className={inputClass('confirmPassword')}
                      />
                      {errors.confirmPassword && (
                        <span
                          id="confirm-password-error"
                          className="mt-1.5 block text-xs text-rose-600"
                        >
                          {errors.confirmPassword}
                        </span>
                      )}
                    </label>
                  )}

                  {formError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-relaxed text-rose-700"
                    >
                      <AlertCircle size={15} className="mt-0.5 shrink-0" />
                      {formError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || isDemo}
                    title={isDemo ? 'Configure Supabase to enable accounts' : undefined}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
                  >
                    {submitting ? (
                      <>
                        <LoaderCircle size={16} className="animate-spin" />
                        {isSignup ? 'Creating account…' : 'Signing in…'}
                      </>
                    ) : (
                      <>
                        {isSignup ? 'Create account' : 'Sign in'}
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-5 text-sm text-slate-600">
                  {isSignup ? 'Already have an account?' : 'New to Study.AI?'}{' '}
                  <Link
                    to={isSignup ? '/login' : '/signup'}
                    className="font-semibold text-emerald-700 transition hover:text-emerald-600"
                  >
                    {isSignup ? 'Sign in' : 'Create one free'}
                  </Link>
                </p>

                <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
                  By continuing you agree to keep your account details private. Your
                  lessons are protected by Row Level Security on every table.
                </p>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
