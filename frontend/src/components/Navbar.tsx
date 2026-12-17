import { Menu, Plus, Sparkles } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

interface NavbarProps {
  onMenuClick: () => void
}

const pageTitles: Record<string, string> = {
  '/': 'Home',
  '/dashboard': 'Dashboard',
  '/documents': 'Documents',
  '/lessons/new': 'New lesson',
  '/settings': 'Settings',
}

export default function Navbar({ onMenuClick }: NavbarProps) {
  const { pathname } = useLocation()
  const { user, isDemo, avatarInitial } = useAuth()
  const title = pageTitles[pathname] ?? 'Study.AI'

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-canvas/85 pt-safe backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:h-20 lg:px-10">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>

        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            Study.AI
          </p>
          <h1 className="truncate font-display text-lg font-bold leading-tight text-slate-900">
            {title}
          </h1>
        </div>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 md:flex">
            <Sparkles size={13} />
            {isDemo ? 'Demo mode' : 'Free plan'}
          </span>

          <Link
            to="/lessons/new"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 sm:px-4 lg:hidden"
          >
            <Plus size={16} strokeWidth={2.5} />
            <span className="hidden sm:inline">New lesson</span>
            <span className="sm:hidden">New</span>
          </Link>

          {user || isDemo ? (
            <Link
              to="/settings"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-bold text-white ring-2 ring-white transition hover:brightness-110"
              aria-label="Open profile settings"
            >
              {avatarInitial}
            </Link>
          ) : (
            <Link
              to="/login"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
