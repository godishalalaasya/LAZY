import { RefreshCw, Sparkles, X } from 'lucide-react'
import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

/**
 * Registers the service worker and shows small toasts for the two PWA events:
 *
 * 1. `offlineReady` — the app shell has been cached, so the interface opens
 *    without a connection. We hide this notice after a few seconds.
 * 2. `needRefresh` — a new version was deployed and is waiting. The student
 *    chooses when to reload, so a lesson in progress is never interrupted.
 *
 * The service worker itself is generated at build time by `vite-plugin-pwa`
 * (see vite.config.ts); this component only handles the user-facing part.
 */
export default function PwaUpdatePrompt() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  // Auto-dismiss the "ready offline" toast so it does not stay forever.
  useEffect(() => {
    if (!offlineReady) return
    const timer = window.setTimeout(() => setOfflineReady(false), 5000)
    return () => window.clearTimeout(timer)
  }, [offlineReady, setOfflineReady])

  if (!offlineReady && !needRefresh) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 z-[80] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/15 sm:left-auto sm:right-6 sm:w-96"
      style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
          {needRefresh ? <RefreshCw size={17} /> : <Sparkles size={17} />}
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900">
            {needRefresh ? 'A new version is ready' : 'Ready to work offline'}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
            {needRefresh
              ? 'Reload to get the latest Study.AI update. Your saved lessons stay safe.'
              : 'Study.AI is now cached on this device. The app shell opens without a connection.'}
          </p>

          {needRefresh && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void updateServiceWorker(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
              >
                <RefreshCw size={13} />
                Reload now
              </button>
              <button
                type="button"
                onClick={() => setNeedRefresh(false)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Later
              </button>
            </div>
          )}
        </div>

        {!needRefresh && (
          <button
            type="button"
            onClick={() => setOfflineReady(false)}
            aria-label="Dismiss offline notice"
            className="shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={15} />
          </button>
        )}
      </div>
    </div>
  )
}
