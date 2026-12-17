import {
  AlertCircle,
  Check,
  Download,
  Lightbulb,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Mail,
  Settings2,
  Share,
  Smartphone,
  UserRound,
  Volume2,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { useInstallPrompt } from '../hooks/useInstallPrompt'

interface ToggleProps {
  enabled: boolean
  onChange: (enabled: boolean) => void
  label: string
}

function Toggle({ enabled, onChange, label }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={label}
      onClick={() => onChange(!enabled)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 ${
        enabled ? 'bg-emerald-500' : 'bg-slate-200'
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
          enabled ? 'left-[22px]' : 'left-0.5'
        }`}
      />
    </button>
  )
}

interface PreferenceRowProps {
  icon: LucideIcon
  title: string
  description: string
  enabled: boolean
  onChange: (enabled: boolean) => void
}

function PreferenceRow({
  icon: Icon,
  title,
  description,
  enabled,
  onChange,
}: PreferenceRowProps) {
  return (
    <div className="flex items-center gap-3 py-4 first:pt-0 last:pb-0">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
        <Icon size={17} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{description}</p>
      </div>
      <Toggle enabled={enabled} onChange={onChange} label={title} />
    </div>
  )
}

export default function Settings() {
  const { user, profile, isDemo, displayName, updateProfile, signOut } = useAuth()
  const { canInstall, isInstalled, isIos, promptInstall } = useInstallPrompt()

  const [username, setUsername] = useState(displayName)
  const [voiceReplies, setVoiceReplies] = useState(
    profile?.preferences.voiceReplies ?? true,
  )
  const [autoHints, setAutoHints] = useState(profile?.preferences.autoHints ?? true)
  const [saving, setSaving] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // If the profile arrives after the first render, fill the form with it.
  useEffect(() => {
    setUsername(displayName)
    setVoiceReplies(profile?.preferences.voiceReplies ?? true)
    setAutoHints(profile?.preferences.autoHints ?? true)
  }, [displayName, profile?.preferences.voiceReplies, profile?.preferences.autoHints])

  async function handleSave() {
    setError(null)
    setSaved(false)

    const trimmed = username.trim()
    if (trimmed.length < 2) {
      setError('Your display name needs at least 2 characters.')
      return
    }

    // Demo mode has no database, but the form should still feel complete.
    if (isDemo) {
      setSaved(true)
      return
    }

    setSaving(true)
    try {
      await updateProfile({
        username: trimmed,
        preferences: { voiceReplies, autoHints },
      })
      setSaved(true)
    } catch (saveError) {
      console.error('Could not save the profile:', saveError)
      setError(
        saveError instanceof Error ? saveError.message : 'Could not save your profile.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleSignOut() {
    setSigningOut(true)
    setError(null)
    try {
      await signOut()
      // The auth listener removes the session and ProtectedRoute redirects.
    } catch (signOutError) {
      console.error('Could not sign out:', signOutError)
      setError(
        signOutError instanceof Error ? signOutError.message : 'Could not sign out.',
      )
      setSigningOut(false)
    }
  }

  const initial = username.trim().charAt(0).toUpperCase() || displayName.charAt(0).toUpperCase()

  return (
    <div className="mx-auto max-w-4xl">
      <div>
        <h2 className="font-display text-3xl font-bold tracking-tight text-slate-950">
          Settings
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Manage your profile and how Study.AI helps you learn.
        </p>
      </div>

      {isDemo && (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-800">
            <AlertCircle size={14} />
            Demo mode
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-amber-900/80">
            Accounts are off because Supabase is not configured. You can still edit this
            form to preview it, but nothing is stored. Add your project URL and anon key
            to{' '}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
              frontend/.env
            </code>{' '}
            to save changes to a real profile.
          </p>
        </div>
      )}

      <div className="mt-8 space-y-6">
        {/* Profile */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <UserRound size={20} />
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">Profile</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                How you appear inside Study.AI.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 font-display text-2xl font-bold text-white shadow-lg shadow-emerald-600/20">
              {initial}
            </div>

            <div className="grid flex-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <UserRound size={12} />
                  Display name
                </span>
                <input
                  value={username}
                  onChange={(event) => {
                    setUsername(event.target.value)
                    setSaved(false)
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <Mail size={12} />
                  Email
                </span>
                <input
                  value={user?.email ?? 'No account in demo mode'}
                  readOnly
                  aria-readonly="true"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500 outline-none"
                />
              </label>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {saving ? (
                <>
                  <LoaderCircle size={15} className="animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  Save profile
                  <Check size={15} />
                </>
              )}
            </button>

            {saved && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <Check size={14} strokeWidth={3} />
                {isDemo ? 'Demo change noted (not saved)' : 'Profile saved'}
              </span>
            )}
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
        </section>

        {/* Preferences */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
              <Settings2 size={20} />
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Learning preferences
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Shape how the tutor talks to you. Saved with your profile.
              </p>
            </div>
          </div>

          <div className="mt-5 divide-y divide-slate-100">
            <PreferenceRow
              icon={Volume2}
              title="Spoken replies"
              description="Read each tutor response aloud when voice mode is active."
              enabled={voiceReplies}
              onChange={(enabled) => {
                setVoiceReplies(enabled)
                setSaved(false)
              }}
            />
            <PreferenceRow
              icon={Lightbulb}
              title="Offer hints early"
              description="Show a gentle hint when you pause on a checkpoint for a while."
              enabled={autoHints}
              onChange={(enabled) => {
                setAutoHints(enabled)
                setSaved(false)
              }}
            />
          </div>
        </section>

        {/* Install the PWA / home-screen app */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <Smartphone size={20} />
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Install the app
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Open Study.AI full screen from your home screen or desktop.
              </p>
            </div>
          </div>

          <div className="mt-5">
            {isInstalled ? (
              <p className="flex items-center gap-2 text-sm font-medium text-emerald-800">
                <Check size={16} strokeWidth={3} />
                Study.AI is installed on this device.
              </p>
            ) : canInstall ? (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void promptInstall()}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
                >
                  <Download size={15} />
                  Install Study.AI
                </button>
                <p className="text-xs leading-relaxed text-slate-500">
                  Adds an icon to your home screen or desktop. The app shell then
                  opens offline; AI features still need a connection.
                </p>
              </div>
            ) : isIos ? (
              <p className="flex items-start gap-2 text-sm leading-relaxed text-slate-600">
                <Share size={16} className="mt-0.5 shrink-0 text-slate-400" />
                <span>
                  On iPhone or iPad, tap the <strong>Share</strong> button in Safari,
                  then choose <strong>Add to Home Screen</strong>.
                </span>
              </p>
            ) : (
              <p className="text-sm leading-relaxed text-slate-600">
                Open your browser menu (⋮ or ⋯) and choose{' '}
                <strong>Install app</strong> or <strong>Add to Home Screen</strong>.
                On Android, you can also install the APK from the GitHub release.
              </p>
            )}
          </div>
        </section>

        {/* Security note */}
        <section className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-6 sm:p-8">
          <div className="flex gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <LockKeyhole size={20} />
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-emerald-950">
                Your keys stay private
              </h3>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-emerald-900/80">
                AI requests run inside Supabase Edge Functions. The Gemini API key is
                stored as a server-side secret and never reaches this browser.
              </p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <p className="flex items-center gap-2 text-xs font-medium text-emerald-900">
                  <Check size={14} strokeWidth={3} />
                  Frontend uses only the anon key
                </p>
                <p className="flex items-center gap-2 text-xs font-medium text-emerald-900">
                  <Check size={14} strokeWidth={3} />
                  Row Level Security on every table
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Account */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">Account</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                {user
                  ? `Signed in as ${user.email ?? 'your account'}.`
                  : 'No account is connected in demo mode.'}
              </p>
            </div>

            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
              >
                <LogOut size={15} />
                {signingOut ? 'Signing out…' : 'Sign out'}
              </button>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Go to sign in
              </Link>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
