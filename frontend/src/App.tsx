import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import AuthPage from './pages/Auth'
import Dashboard from './pages/Dashboard'
import Home from './pages/Home'
import LessonWorkspace from './pages/LessonWorkspace'
import NewLesson from './pages/NewLesson'
import Settings from './pages/Settings'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public pages */}
        <Route path="login" element={<AuthPage key="login" mode="signin" />} />
        <Route path="signup" element={<AuthPage key="signup" mode="signup" />} />

        {/* The workspace is immersive: it has its own focused header. */}
        <Route
          path="lessons/:lessonId"
          element={
            <ProtectedRoute>
              <LessonWorkspace />
            </ProtectedRoute>
          }
        />

        <Route element={<Layout />}>
          {/* The landing page is public so visitors can look around first. */}
          <Route index element={<Home />} />

          {/* Everything else in the app shell needs an account (or demo mode). */}
          <Route element={<ProtectedRoute />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="lessons/new" element={<NewLesson />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
