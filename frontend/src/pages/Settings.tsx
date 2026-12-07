import {
  Check,
  Lightbulb,
  LockKeyhole,
  Mail,
  Settings2,
  UserRound,
  Volume2,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'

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
  const [voiceReplies, setVoiceReplies] = useState(true)
  const [autoHints, setAutoHints] = useState(true)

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
              S
            </div>

            <div className="grid flex-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <UserRound size={12} />
                  Display name
                </span>
                <input
                  value="Student"
                  readOnly
                  aria-readonly="true"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <Mail size={12} />
                  Email
                </span>
                <input
                  value="student@example.com"
                  readOnly
                  aria-readonly="true"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 outline-none"
                />
              </label>
            </div>
          </div>

          <p className="mt-5 text-xs text-slate-500">
            Profile editing arrives with Supabase auth in Phase 3.
          </p>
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
                Shape how the tutor talks to you.
              </p>
            </div>
          </div>

          <div className="mt-5 divide-y divide-slate-100">
            <PreferenceRow
              icon={Volume2}
              title="Spoken replies"
              description="Read each tutor response aloud when voice mode is active."
              enabled={voiceReplies}
              onChange={setVoiceReplies}
            />
            <PreferenceRow
              icon={Lightbulb}
              title="Offer hints early"
              description="Show a gentle hint when you pause on a checkpoint for a while."
              enabled={autoHints}
              onChange={setAutoHints}
            />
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
      </div>
    </div>
  )
}
