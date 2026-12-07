import { LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

interface ProtectedRouteProps {
  /** Pass a page here, or leave it empty to protect a group of <Route>s. */
  children?: ReactNode
}

/**
 * Sends signed-out visitors to the login page and remembers where they were
 * heading, so `/login?next=/dashboard` can return them there.
 * In demo mode there is no account system, so pages stay reachable.
 */
export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading, isDemo } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-canvas text-slate-500">
        <LoaderCircle size={22} className="animate-spin text-emerald-600" />
        <p className="text-sm font-medium">Checking your session…</p>
      </div>
    )
  }

  if (!user && !isDemo) {
    const next = `${location.pathname}${location.search}`
    return (
      <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />
    )
  }

  return <>{children ?? <Outlet />}</>
}
