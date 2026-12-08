import {
  AlertCircle,
  Mic,
  MicOff,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import {
  createSpeechRecognizer,
  isSpeechRecognitionSupported,
  type SpeechRecognizer,
} from '../../services/speechRecognition'

interface VoiceControlsProps {
  /** Receives the final transcript after the student releases the mic. */
  onTranscript: (text: string) => void
  /** True while the tutor is replying, so a new question waits its turn. */
  disabled?: boolean
  voiceRepliesEnabled: boolean
  onToggleVoiceReplies: () => void
  speaking: boolean
  onStopSpeaking: () => void
  speechOutputSupported: boolean
}

/**
 * Push-to-talk and playback controls for the tutor chat.
 *
 * Holding the button (or Space/Enter while it is focused) listens; releasing
 * stops and hands the transcript to the chat. Every unsupported browser still
 * gets a text box, so voice is an enhancement rather than a requirement.
 */
export default function VoiceControls({
  onTranscript,
  disabled = false,
  voiceRepliesEnabled,
  onToggleVoiceReplies,
  speaking,
  onStopSpeaking,
  speechOutputSupported,
}: VoiceControlsProps) {
  const recognitionSupported = isSpeechRecognitionSupported()
  const anyVoiceAvailable = recognitionSupported || speechOutputSupported

  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState<string | null>(null)

  const recognizerRef = useRef<SpeechRecognizer | null>(null)
  // State updates are async; this guards against a pointer down and key down
  // (or a very fast double click) starting two recognizers.
  const listeningRef = useRef(false)

  // Abandon any recording when the lesson page unmounts.
  useEffect(() => {
    return () => {
      recognizerRef.current?.abort()
    }
  }, [])

  // If a reply starts while the button is held (for example a quick prompt was
  // clicked with another finger), release the mic and throw the partial away
  // rather than sending the tutor's own voice back as a question.
  useEffect(() => {
    if (!disabled) return
    recognizerRef.current?.abort()
  }, [disabled])

  const startListening = () => {
    if (disabled || !recognitionSupported || listeningRef.current) return

    // Speak and listen at the same time and the microphone hears the tutor.
    onStopSpeaking()
    setError(null)
    setInterim('')

    const recognizer = createSpeechRecognizer({
      onTranscript: (text) => onTranscript(text),
      onInterim: (text) => setInterim(text),
      onError: (message) => setError(message),
      onListeningChange: (next) => {
        listeningRef.current = next
        setListening(next)
        if (!next) setInterim('')
      },
    })

    if (!recognizer) {
      setError(
        'Speech recognition is not available in this browser. Type your message instead.',
      )
      return
    }

    // Drop the previous (finished) recognizer before creating a new hold.
    recognizerRef.current?.abort()
    recognizerRef.current = recognizer
    listeningRef.current = true
    setListening(true)
    recognizer.start()
  }

  const stopListening = () => {
    recognizerRef.current?.stop()
  }

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.preventDefault()
    event.currentTarget.focus()
    event.currentTarget.setPointerCapture(event.pointerId)
    startListening()
  }

  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault()
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    stopListening()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== ' ' && event.key !== 'Enter') return
    // Stop the browser from turning Space into a click as well.
    event.preventDefault()
    if (!event.repeat) startListening()
  }

  const handleKeyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== ' ' && event.key !== 'Enter') return
    event.preventDefault()
    stopListening()
  }

  if (!anyVoiceAvailable) {
    return (
      <div className="border-b border-slate-100 bg-slate-50/70 px-3 py-2.5">
        <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
          <MicOff size={13} className="mt-0.5 shrink-0 text-slate-400" />
          Voice is not available in this browser. Type your question below — the
          lesson works exactly the same.
        </p>
      </div>
    )
  }

  return (
    <div className="border-b border-slate-100 bg-slate-50/70 px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {recognitionSupported ? (
          <button
            type="button"
            disabled={disabled}
            aria-pressed={listening}
            aria-label={
              listening
                ? 'Listening. Release to send your question.'
                : 'Hold to talk. Release to send your question.'
            }
            title={
              disabled
                ? 'Wait for the tutor to finish replying'
                : 'Hold to talk, release to send'
            }
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerCancel={stopListening}
            onPointerLeave={(event) => {
              // If the pointer leaves while held (and capture is unavailable,
              // as in some older browsers), finish the recording cleanly.
              if (event.buttons > 0) stopListening()
            }}
            onKeyDown={handleKeyDown}
            onKeyUp={handleKeyUp}
            onBlur={stopListening}
            className={`inline-flex select-none items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
              listening
                ? 'bg-rose-600 text-white shadow-sm shadow-rose-600/20'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800'
            }`}
          >
            {listening ? (
              <Mic size={13} className="animate-pulse" />
            ) : (
              <Mic size={13} />
            )}
            {listening ? 'Release to send' : 'Hold to talk'}
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-400">
            <MicOff size={13} />
            Voice input unavailable
          </span>
        )}

        {speechOutputSupported && (
          <button
            type="button"
            onClick={onToggleVoiceReplies}
            aria-pressed={voiceRepliesEnabled}
            title={
              voiceRepliesEnabled
                ? 'Stop reading new tutor replies aloud'
                : 'Read new tutor replies aloud'
            }
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 ${
              voiceRepliesEnabled
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100'
            }`}
          >
            {voiceRepliesEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
            Replies {voiceRepliesEnabled ? 'on' : 'off'}
          </button>
        )}

        {speaking && (
          <button
            type="button"
            onClick={onStopSpeaking}
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2"
          >
            <Square size={10} fill="currentColor" />
            Stop
          </button>
        )}
      </div>

      {listening ? (
        <p
          className="mt-2 truncate text-[11px] italic leading-relaxed text-emerald-700"
          aria-live="polite"
        >
          {interim || 'Listening…'}
        </p>
      ) : error ? (
        <p
          role="alert"
          className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-rose-700"
        >
          <AlertCircle size={12} className="mt-0.5 shrink-0" />
          {error}
        </p>
      ) : (
        <p className="mt-2 text-[10px] leading-relaxed text-slate-400">
          {recognitionSupported
            ? 'Hold the mic, speak, then release. You can type instead at any time.'
            : 'Speech input is not available here, but spoken replies and typing still work.'}
          {!speechOutputSupported && ' Spoken replies are not available in this browser.'}
        </p>
      )}
    </div>
  )
}
