/**
 * Speech-to-text wrapper around the browser Web Speech API.
 *
 * Phase 8 uses this for push-to-talk. The API is experimental and only exists
 * in some browsers (Chrome, Edge, recent Safari), so nothing here is imported
 * at module load: the lesson checks `isSpeechRecognitionSupported()` first and
 * falls back to typing when the answer is no.
 *
 * TypeScript's DOM library does not describe SpeechRecognition yet, so this
 * file declares the small surface we actually use. Keeping the types local
 * means an unsupported browser cannot break the app at compile time.
 */

interface SpeechRecognitionAlternativeLike {
  transcript: string
  confidence: number
}

interface SpeechRecognitionResultLike {
  isFinal: boolean
  length: number
  [index: number]: SpeechRecognitionAlternativeLike
}

interface SpeechRecognitionResultListLike {
  length: number
  [index: number]: SpeechRecognitionResultLike
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number
  results: SpeechRecognitionResultListLike
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string
  message: string
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start: () => void
  stop: () => void
  abort: () => void
  onstart: (() => void) | null
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike

/** Callbacks the lesson UI provides when it creates a recognizer. */
export interface SpeechRecognizerCallbacks {
  /** Fires once with the final transcript after the student stops talking. */
  onTranscript: (text: string) => void
  /** Fires while the student is still speaking, for a live preview. */
  onInterim?: (text: string) => void
  /** A friendly message, never a raw browser error code. */
  onError?: (message: string) => void
  onListeningChange?: (listening: boolean) => void
}

/** The tiny controller returned by `createSpeechRecognizer`. */
export interface SpeechRecognizer {
  start: () => void
  stop: () => void
  /** Stop immediately and discard any pending result (used on unmount). */
  abort: () => void
}

/**
 * Find the browser's implementation. Chrome and Safari only expose the
 * `webkit`-prefixed name, so both spellings are checked.
 */
function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null

  const browserWindow = window as typeof window & {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }

  return (
    browserWindow.SpeechRecognition ?? browserWindow.webkitSpeechRecognition ?? null
  )
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null
}

/**
 * Microphone permission helpers.
 *
 * Browsers that support `navigator.permissions.query({ name: 'microphone' })`
 * can tell us whether the student has already allowed the mic, will be asked,
 * or has blocked it. Firefox/Safari do not expose the microphone permission
 * there, so they report `'unsupported'` and the UI falls back to letting the
 * speech recognizer itself ask for access.
 */
export type MicrophonePermissionState =
  | 'granted'
  | 'prompt'
  | 'denied'
  | 'unsupported'

/** Result of explicitly asking for microphone access with getUserMedia. */
export type MicrophoneRequestResult =
  | 'granted'
  | 'denied'
  | 'no-device'
  | 'unsupported'

function normalizePermissionState(state: PermissionState): MicrophonePermissionState {
  if (state === 'granted' || state === 'denied') return state
  return 'prompt'
}

/**
 * Watch the microphone permission. Calls `onChange` immediately with the
 * current state (or `'unsupported'`) and again whenever the student changes it
 * in the browser's site settings. Returns an unsubscribe function.
 */
export function watchMicrophonePermission(
  onChange: (state: MicrophonePermissionState) => void,
): () => void {
  if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
    onChange('unsupported')
    return () => {}
  }

  let cancelled = false
  let status: PermissionStatus | null = null

  const handleChange = () => {
    if (status) onChange(normalizePermissionState(status.state))
  }

  navigator.permissions
    // TypeScript's PermissionName union omits 'microphone' in some versions,
    // but browsers that support it accept this exact descriptor.
    .query({ name: 'microphone' as PermissionName })
    .then((result) => {
      if (cancelled) return
      status = result
      handleChange()
      result.addEventListener('change', handleChange)
    })
    .catch(() => {
      if (!cancelled) onChange('unsupported')
    })

  return () => {
    cancelled = true
    status?.removeEventListener('change', handleChange)
  }
}

/**
 * Ask the browser for microphone access with a short audio-only capture.
 *
 * This gives a clear "blocked" or "no microphone" answer before the speech
 * recognizer starts. The temporary stream is stopped immediately so the mic is
 * not held open while the student reads the prompt.
 */
export async function requestMicrophonePermission(): Promise<MicrophoneRequestResult> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices?.getUserMedia
  ) {
    return 'unsupported'
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    stream.getTracks().forEach((track) => track.stop())
    return 'granted'
  } catch (error) {
    if (error instanceof DOMException) {
      if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
        return 'denied'
      }
      if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        return 'no-device'
      }
    }
    return 'denied'
  }
}

/** Turn browser error codes into something a student can act on. */
function describeRecognitionError(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access was blocked. Allow the microphone in your browser settings, or type your message instead.'
    case 'audio-capture':
      return 'No microphone was found. Check that one is connected, or type your message instead.'
    case 'no-speech':
      return 'I did not hear anything. Hold the microphone button and speak, or type instead.'
    case 'network':
      return 'Speech recognition needs an internet connection in this browser. Type your message instead.'
    case 'language-not-supported':
      return 'This browser does not support speech recognition for your language yet. Type your message instead.'
    case 'aborted':
      // The student interrupted or navigated away; that is not an error.
      return ''
    default:
      return 'Voice input stopped unexpectedly. Try again, or type your message.'
  }
}

/**
 * Create a push-to-talk recognizer.
 *
 * Returns `null` when the browser has no implementation. The caller should
 * always offer the text box as a fallback.
 */
export function createSpeechRecognizer(
  callbacks: SpeechRecognizerCallbacks,
): SpeechRecognizer | null {
  const Constructor = getSpeechRecognitionConstructor()
  if (!Constructor) return null

  const recognition = new Constructor()

  // A single utterance is all push-to-talk needs. `interimResults` lets the
  // chat show words while the student is still holding the button.
  recognition.lang =
    (typeof document !== 'undefined' && document.documentElement.lang) ||
    (typeof navigator !== 'undefined' && navigator.language) ||
    'en-US'
  recognition.continuous = false
  recognition.interimResults = true
  recognition.maxAlternatives = 1

  let listening = false
  let closed = false
  let delivered = false
  let failed = false
  let finalTranscript = ''
  let interimTranscript = ''

  const setListening = (next: boolean) => {
    if (listening === next) return
    listening = next
    callbacks.onListeningChange?.(next)
  }

  recognition.onstart = () => setListening(true)

  recognition.onresult = (event) => {
    let finalText = ''
    let interimText = ''

    // Results are cumulative for the whole utterance, so rebuild both strings
    // from scratch instead of appending just the newest item.
    for (let index = 0; index < event.results.length; index += 1) {
      const result = event.results[index]
      const transcript = result[0]?.transcript ?? ''

      if (result.isFinal) finalText += transcript
      else interimText += transcript
    }

    finalTranscript = finalText.trim()

    const nextInterim = interimText.trim()
    interimTranscript = nextInterim
    if (nextInterim) callbacks.onInterim?.(nextInterim)
  }

  recognition.onerror = (event) => {
    failed = true
    const message = describeRecognitionError(event.error)
    if (message) callbacks.onError?.(message)
    setListening(false)
  }

  recognition.onend = () => {
    setListening(false)

    // Deliver exactly once. Some browsers fire several result events while a
    // sentence settles; sending each one would post the same question twice.
    // If the browser never finalised the last words, the interim preview is
    // still the best transcript we have.
    const transcript = finalTranscript || interimTranscript

    if (!delivered && !failed && transcript) {
      delivered = true
      callbacks.onInterim?.('')
      callbacks.onTranscript(transcript)
    }
  }

  const start = () => {
    if (closed) return

    delivered = false
    failed = false
    finalTranscript = ''
    interimTranscript = ''

    try {
      recognition.start()
      // Reflect the intent immediately; `onstart` can arrive a moment later.
      setListening(true)
    } catch (error) {
      // Calling start() twice throws InvalidStateError. That only happens when
      // a previous hold has not finished, so there is nothing to recover.
      if (error instanceof DOMException && error.name === 'InvalidStateError') {
        return
      }
      callbacks.onError?.(
        'Voice input could not start. Try again, or type your message instead.',
      )
      setListening(false)
    }
  }

  const stop = () => {
    if (closed) return
    try {
      recognition.stop()
    } catch {
      // Stop before the browser started listening is harmless.
    }
  }

  const abort = () => {
    closed = true
    try {
      recognition.abort()
    } catch {
      // The recognizer may already have stopped.
    }
    setListening(false)
  }

  return { start, stop, abort }
}
