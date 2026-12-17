import { useEffect, useState } from 'react'

/**
 * Track whether the browser thinks it has a network connection.
 *
 * `navigator.onLine` is only a hint (it can be true on a Wi-Fi network with no
 * internet), but it is enough to show an offline banner. The browser fires
 * `online` / `offline` events on `window` whenever the status changes.
 */
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  )

  useEffect(() => {
    const handleOnline = () => setOnline(true)
    const handleOffline = () => setOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  return online
}
