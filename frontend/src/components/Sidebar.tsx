import {
  Download,
  FileText,
  Flame,
  GraduationCap,
  Home,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Plus,
  Settings,
  Trophy,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { useInstallPrompt } from '../hooks/useInstallPrompt'

interface SidebarProps {
  open: boolean
  onClose: () => void
}

const navigation = [
  { name: 'Home', to: '/', icon: Home, end: true },
  { name: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, end: false },
  { name: 'Exam Prep', to: '/exam', icon: ListChecks, end: false },
  { name: 'Documents', to: '/documents', icon: FileText, end: false },
  { name: 'Progress', to: '/progress', icon: Trophy, end: false },
  { name: 'Settings', to: '/settings', icon: Settings, end: false },
]

export default function Sidebar({ open, onClose }: SidebarProps) {
  const { user, isDemo, displayName, avatarInitial, signOut } = useAuth()
  const { canInstall, promptInstall } = useInstallPrompt()
  const [signingOut, setSigningOut] = useState(false)

  // Signed-out visitors can still browse the public home page.
  const signedIn = Boolean(user) || isDemo
  const accountLabel = isDemo
    ? 'Demo mode'
    : user?.email ?? 'Sign in to save lessons'

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await signOut()
    } catch (error) {
      console.error('Could not sign out:', error)
      setSigningOut(false)
    }
  }

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 transform flex-col overflow-y-auto bg-slate-950 pb-safe pl-safe pt-safe transition-transform duration-300 ease-out lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Sidebar"
      >
      <div className="flex h-20 shrink-0 items-center justify-between px-6">
        <Link to="/" onClick={onClose} className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-500/25">
            <GraduationCap size={22} className="text-white" strokeWidth={2.2} />
          </span>
          <span>
            <span className="block font-display text-lg font-bold leading-tight text-white">
              Study.AI
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
              AI Tutor
            </span>
          </span>
        </Link>

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
      </div>

      <div className="px-4 pt-4">
        <Link
          to="/lessons/new"
          onClick={onClose}
          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
        >
          <Plus size={16} strokeWidth={2.5} />
          New lesson
        </Link>

        {canInstall && (
          <button
            type="button"
            onClick={() => void promptInstall()}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-2.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-400/20"
          >
            <Download size={16} />
            Install app
          </button>
        )}
      </div>

      <nav className="mt-6 space-y-1 px-3" aria-label="Primary">
        {navigation.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onClose}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-white/10 text-white'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  size={18}
                  className={
                    isActive
                      ? 'text-emerald-400'
                      : 'text-slate-500 transition group-hover:text-slate-300'
                  }
                />
                <span>{item.name}</span>
                {isActive && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-400" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto p-4">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <Flame size={14} />
            Weekly goal
          </div>
          <p className="mt-2 text-sm text-slate-300">3 of 5 lessons</p>
          <div className="mt-3 h-1.5 rounded-full bg-white/10">
            <div className="h-full w-3/5 rounded-full bg-gradient-to-r from-emerald-400 to-teal-300" />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Two more lessons to keep your streak alive.
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
          <Link
            to={signedIn ? '/settings' : '/login'}
            onClick={onClose}
            className="flex min-w-0 flex-1 items-center gap-3 text-left transition hover:opacity-90"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-orange-400 text-sm font-bold text-slate-900">
              {signedIn ? avatarInitial : '?'}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-white">
                {signedIn ? displayName : 'Guest'}
              </span>
              <span className="block truncate text-xs text-slate-500">
                {accountLabel}
              </span>
            </span>
          </Link>

          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-label="Sign out"
              title="Sign out"
              className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
            >
              <LogOut size={16} />
            </button>
          )}
        </div>
      </div>
      </aside>
    </>
  )
}
