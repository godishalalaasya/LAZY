import { WifiOff } from 'lucide-react'
import { useOnlineStatus } from '../hooks/useOnlineStatus'

interface OfflineBannerProps {
  /** Extra classes, e.g. horizontal padding to line up with a page header. */
  className?: string
}

/**
 * A slim amber bar shown only while the browser is offline. It tells the
 * student what still works (the cached app shell and locally saved data) and
 * what needs a connection (AI replies, uploads, voice recognition).
 */
export default function OfflineBanner({ className = '' }: OfflineBannerProps) {
  const online = useOnlineStatus()
  if (online) return null

  return (
    <div
      role="status"
      className={`flex shrink-0 items-start gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs leading-relaxed text-amber-900 sm:px-6 ${className}`}
    >
      <WifiOff size={14} className="mt-0.5 shrink-0" />
      <span>
        You are offline. The app shell and saved screens still open, but AI
        replies, uploads and voice input need a connection.
      </span>
    </div>
  )
}
