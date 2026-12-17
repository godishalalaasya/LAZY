import { Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import OfflineBanner from './OfflineBanner'
import Sidebar from './Sidebar'

// Evaluated once when the module loads, keeping render pure.
const currentYear = new Date().getFullYear()

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setSidebarOpen(false)
  }, [location.pathname])

  return (
    <div className="min-h-dvh bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-900 focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
      >
        Skip to content
      </a>

      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-h-dvh flex-col lg:pl-72">
        <Navbar onMenuClick={() => setSidebarOpen(true)} />
        <OfflineBanner />

        <main
          id="main-content"
          className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-6 sm:px-6 lg:px-10 lg:pt-10"
        >
          <Outlet />
        </main>

        <footer className="border-t border-slate-200/70">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
            <p>© {currentYear} Study.AI. Built for understanding.</p>
            <p className="flex items-center gap-1.5">
              <Sparkles size={12} className="text-emerald-600" />
              Step-by-step · Whiteboard · Voice · Exam prep
            </p>
          </div>
        </footer>
      </div>
    </div>
  )
}
