import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

/**
 * Last line of defence for rendering errors (Phase 12).
 *
 * React stops rendering a component tree when a render throws. Without a
 * boundary the whole page would go blank. This class component catches the
 * error, logs it for developers, and shows a friendly screen with a reload
 * button. Saved lessons and documents live in Supabase, so a reload is safe.
 *
 * Error boundaries must be class components: React has no hook equivalent yet.
 */
export default class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Unknown error',
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep the details in the console for debugging; the student sees the
    // polite message below instead of a stack trace.
    console.error('Study.AI hit an unexpected error:', error, info.componentStack)
  }

  private handleRetry = () => {
    this.setState({ hasError: false, message: '' })
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-canvas px-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <AlertTriangle size={28} />
        </div>
        <div className="max-w-md space-y-2">
          <h1 className="text-xl font-semibold text-slate-900">
            Something went wrong on this screen
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            Your lessons and documents are saved safely. Try again, or reload the
            app if the screen stays stuck.
          </p>
          {import.meta.env.DEV && this.state.message && (
            <p className="rounded-lg bg-slate-100 px-3 py-2 font-mono text-xs text-slate-600">
              {this.state.message}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={this.handleRetry}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            <RefreshCw size={16} />
            Reload app
          </button>
        </div>
      </div>
    )
  }
}
