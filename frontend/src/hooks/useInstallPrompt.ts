import { useCallback, useEffect, useState } from 'react'

/**
 * The event Chromium browsers fire when the app meets the PWA install rules.
 * It is not in TypeScript's DOM library yet, so only the two methods we call
 * are described here.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

/** Safari on iPhone/iPad never fires `beforeinstallprompt`; we show a hint instead. */
function detectIos(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  const isAppleMobile = /iPad|iPhone|iPod/.test(ua)
  // iPadOS 13+ reports itself as a Mac, but has a touch screen.
  const isIpadOs =
    navigator.platform === 'MacIntel' && (navigator as Navigator & { maxTouchPoints?: number }).maxTouchPoints! > 1
  return isAppleMobile || isIpadOs
}

/** True when the app is already running from the home screen / standalone window. */
function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false
  const iosStandalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  const mediaStandalone = window.matchMedia('(display-mode: standalone)').matches
  return iosStandalone || mediaStandalone
}

export interface InstallPromptState {
  /** True when the browser has offered a native "Install app" prompt. */
  canInstall: boolean
  /** True when Study.AI is already open as an installed app. */
  isInstalled: boolean
  /** True on iPhone/iPad, where the user has to use Share → Add to Home Screen. */
  isIos: boolean
  /** Show the browser's install prompt. Does nothing when `canInstall` is false. */
  promptInstall: () => Promise<void>
}

/**
 * Small wrapper around the browser's PWA install flow.
 *
 * Chrome/Edge on Android and desktop fire `beforeinstallprompt` once the
 * manifest, service worker and icons are valid. We save that event and let a
 * button trigger it later — the browser requires `prompt()` to happen inside a
 * user click. Safari never fires it, so `isIos` lets the UI explain the manual
 * route instead.
 */
export function useInstallPrompt(): InstallPromptState {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null)
  const [isInstalled, setIsInstalled] = useState(detectStandalone)
  const [isIos] = useState(detectIos)

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      // Keep the event so it can be shown when the student clicks "Install".
      event.preventDefault()
      setDeferredPrompt(event as BeforeInstallPromptEvent)
    }

    const handleInstalled = () => {
      setDeferredPrompt(null)
      setIsInstalled(true)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return

    await deferredPrompt.prompt()
    const choice = await deferredPrompt.userChoice

    // An event can only be used once, so clear it either way. If the user
    // dismissed the prompt, the browser may fire a fresh event later.
    setDeferredPrompt(null)
    if (choice.outcome === 'accepted') {
      setIsInstalled(true)
    }
  }, [deferredPrompt])

  return {
    canInstall: deferredPrompt !== null && !isInstalled,
    isInstalled,
    isIos,
    promptInstall,
  }
}
