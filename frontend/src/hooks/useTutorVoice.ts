import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/useAuth'
import {
  isSpeechSynthesisSupported,
  speakText,
  stopSpeaking,
  toSpeakableText,
} from '../services/speechSynthesis'

/**
 * Lesson-level voice state.
 *
 * `voiceReplies` in the profile decides whether new tutor replies are read
 * aloud automatically. The chat also has a per-lesson toggle, and every tutor
 * bubble has a "Listen" button, so voice never blocks the typed conversation.
 */
export interface TutorVoice {
  /** False when this browser cannot synthesise speech. */
  supported: boolean
  /** True when new tutor replies should be spoken automatically. */
  enabled: boolean
  /** True while an utterance is playing. */
  speaking: boolean
  toggleEnabled: () => void
  /** Speak automatically, respecting the on/off toggle. */
  speak: (text: string) => void
  /** Speak because the student asked, even when auto-speak is off. */
  speakNow: (text: string) => void
  /** Stop the current utterance (interrupt). */
  stop: () => void
}

export function useTutorVoice(): TutorVoice {
  const { profile } = useAuth()
  const preferred = profile?.preferences.voiceReplies ?? true

  const [voiceOverride, setVoiceOverride] = useState<boolean | null>(null)
  const [speaking, setSpeaking] = useState(false)

  // The saved preference is the default; the per-lesson button overrides it
  // for this visit without touching the profile.
  const enabled = voiceOverride ?? preferred

  // Refs let event handlers read the latest values without re-subscribing.
  const enabledRef = useRef(enabled)
  // Each new utterance gets an id so a late `onend` from an interrupted reply
  // cannot switch off the "speaking" state of the newer one.
  const requestRef = useRef(0)
  // A reply can arrive after the student left the lesson. The cleanup effect
  // flips this so that late promise callbacks do not start talking elsewhere.
  const disposedRef = useRef(false)
  const supported = isSpeechSynthesisSupported()

  useEffect(() => {
    enabledRef.current = enabled
  }, [enabled])

  const stop = useCallback(() => {
    requestRef.current += 1
    stopSpeaking()
    setSpeaking(false)
  }, [])

  const settle = useCallback((requestId: number) => {
    if (requestRef.current === requestId) setSpeaking(false)
  }, [])

  const speak = useCallback(
    (text: string, force: boolean) => {
      if (disposedRef.current) return
      if (!supported || (!force && !enabledRef.current)) return
      if (!toSpeakableText(text)) return

      const requestId = requestRef.current + 1
      requestRef.current = requestId

      const started = speakText(text, {
        onStart: () => {
          if (requestRef.current === requestId) setSpeaking(true)
        },
        onEnd: () => settle(requestId),
        onError: () => settle(requestId),
      })

      // Show the Stop button immediately; `onstart` can be delayed.
      if (started) setSpeaking(true)
    },
    [settle, supported],
  )

  const speakAuto = useCallback((text: string) => speak(text, false), [speak])
  const speakNow = useCallback((text: string) => speak(text, true), [speak])

  const toggleEnabled = useCallback(() => {
    const next = !enabledRef.current
    enabledRef.current = next
    setVoiceOverride(next)
    // Turning voice off should also silence the current sentence.
    if (!next) stop()
  }, [stop])

  // Leaving the lesson must not leave the tutor talking to an empty page.
  // `disposedRef` also guards replies that resolve after navigation.
  useEffect(() => {
    disposedRef.current = false

    return () => {
      disposedRef.current = true
      requestRef.current += 1
      stopSpeaking()
    }
  }, [])

  return {
    supported,
    enabled,
    speaking,
    toggleEnabled,
    speak: speakAuto,
    speakNow,
    stop,
  }
}
