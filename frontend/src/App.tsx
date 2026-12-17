import { LoaderCircle } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import PwaUpdatePrompt from './components/PwaUpdatePrompt'
import AuthPage from './pages/Auth'
import Dashboard from './pages/Dashboard'
import Documents from './pages/Documents'
import ExamPrep from './pages/ExamPrep'
import Home from './pages/Home'
import NewLesson from './pages/NewLesson'
import Progress from './pages/Progress'
import Settings from './pages/Settings'

/**
 * The lesson workspace pulls in KaTeX and Recharts, which are large. Loading it
 * only when a lesson opens keeps the landing page and dashboard quick, and puts
 * all whiteboard code in its own JavaScript chunk.
 */
const LessonWorkspace = lazy(() => import('./pages/LessonWorkspace'))

function WorkspaceLoading() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-canvas text-slate-500">
      <LoaderCircle size={24} className="animate-spin text-emerald-600" />
      <p className="text-sm font-medium">Opening your lesson…</p>
    </div>
  )
}

/**
 * Vite's BASE_URL is `/` locally and on Android/Vercel, or `/LAZY/` on GitHub
 * Pages. React Router wants a basename without a trailing slash (`/LAZY`).
 */
const routerBasename = import.meta.env.BASE_URL.replace(/\/+$/, '') || '/'

export default function App() {
  return (
    <BrowserRouter basename={routerBasename}>
      <PwaUpdatePrompt />
      <Routes>
        {/* Public pages */}
        <Route path="login" element={<AuthPage key="login" mode="signin" />} />
        <Route path="signup" element={<AuthPage key="signup" mode="signup" />} />

        {/* The workspace is immersive: it has its own focused header. */}
        <Route
          path="lessons/:lessonId"
          element={
            <ProtectedRoute>
              <Suspense fallback={<WorkspaceLoading />}>
                <LessonWorkspace />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route element={<Layout />}>
          {/* The landing page is public so visitors can look around first. */}
          <Route index element={<Home />} />

          {/* Everything else in the app shell needs an account (or demo mode). */}
          <Route element={<ProtectedRoute />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="documents" element={<Documents />} />
            <Route path="exam" element={<ExamPrep />} />
            <Route path="progress" element={<Progress />} />
            <Route path="lessons/new" element={<NewLesson />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
