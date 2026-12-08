/**
 * Spoken replies using the browser's built-in speech synthesis.
 *
 * The tutor writes Markdown and LaTeX, which sound terrible when read
 * literally ("backslash frac..."). `toSpeakableText` makes a light, readable
 * copy for the voice; the original message stays untouched on screen.
 *
 * Like speech recognition, support differs by browser. The UI detects it with
 * `isSpeechSynthesisSupported()` and keeps typed replies available regardless.
 */

const DEFAULT_LANGUAGE = 'en-US'

export interface SpeakOptions {
  lang?: string
  rate?: number
  onStart?: () => void
  onEnd?: () => void
  onError?: () => void
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  )
}

/** Stop whatever the tutor is currently saying. Safe to call at any time. */
export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return
  window.speechSynthesis.cancel()
}

/**
 * Pick a voice that matches the requested language.
 * Browsers load the voice list asynchronously, so this can legitimately return
 * null on the first call; the browser default is then used.
 */
function findVoice(lang: string): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices()
  if (voices.length === 0) return null

  const target = lang.toLowerCase()
  const exact = voices.find((voice) => voice.lang.toLowerCase() === target)
  if (exact) return exact

  const language = target.split('-')[0]
  return voices.find((voice) => voice.lang.toLowerCase().startsWith(language)) ?? null
}

/**
 * Convert the tutor's Markdown/LaTeX into something a speech engine can read.
 * This is intentionally forgiving rather than a full parser: it removes the
 * loudest symbols and turns common maths into spoken words.
 */
export function toSpeakableText(input: string): string {
  let text = input

  // Fenced and inline code blocks are not useful spoken content.
  text = text.replace(/```[\s\S]*?```/g, ' ')
  text = text.replace(/`([^`]+)`/g, '$1')

  // Markdown links keep their label; bare URLs become a short pause.
  text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
  text = text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  text = text.replace(/https?:\/\/\S+/g, ' ')

  // LaTeX delimiters, then common commands that matter for meaning.
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, '$1')
  text = text.replace(/\$([^$\n]+?)\$/g, '$1')
  text = text.replace(/\\\(|\\\)|\\\[|\\\]/g, ' ')
  text = text.replace(/\\text\{([^}]*)\}/g, '$1')
  text = text.replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1 over $2')
  text = text.replace(
    /\\sqrt\{([^}]*)\}/g,
    (_match, inside: string) => `the square root of ${inside}`,
  )
  text = text.replace(/\\(?:times|cdot)\b/g, ' times ')
  text = text.replace(/\\div\b/g, ' divided by ')
  text = text.replace(/\\pm\b/g, ' plus or minus ')
  text = text.replace(/\\(?:le|leq)\b/g, ' less than or equal to ')
  text = text.replace(/\\(?:ge|geq)\b/g, ' greater than or equal to ')
  text = text.replace(/\\to\b/g, ' leads to ')
  text = text.replace(/\\pi\b/g, ' pi ')
  text = text.replace(/\\theta\b/g, ' theta ')
  text = text.replace(/\\[a-zA-Z]+/g, ' ')

  // Remove the remaining LaTeX/markdown punctuation and turn maths shorthand
  // into words. These replacements are deliberately outside code blocks only.
  text = text.replace(/[{}]/g, ' ')
  text = text.replace(/\*\*|__|~~/g, '')
  text = text.replace(/[*_#>|]/g, ' ')
  text = text.replace(/\^/g, ' to the power of ')
  text = text.replace(/[≈]/g, ' approximately ')
  text = text.replace(/[≤]/g, ' less than or equal to ')
  text = text.replace(/[≥]/g, ' greater than or equal to ')
  text = text.replace(/[×]/g, ' times ')
  text = text.replace(/[÷]/g, ' divided by ')
  text = text.replace(/[±]/g, ' plus or minus ')
  text = text.replace(/[√]/g, ' square root of ')
  text = text.replace(/[π]/g, ' pi ')
  text = text.replace(/[→]/g, ' leads to ')

  return text.replace(/\s+/g, ' ').trim()
}

/**
 * Speak one reply, cancelling anything already being said.
 *
 * Returns `false` when there is nothing to say or the browser has no speech
 * synthesis. `onEnd` / `onError` are not called for a cancellation, because
 * interrupting the tutor is a normal action, not a failure.
 */
export function speakText(text: string, options: SpeakOptions = {}): boolean {
  if (!isSpeechSynthesisSupported()) return false

  const speakable = toSpeakableText(text)
  if (!speakable) return false

  stopSpeaking()

  const utterance = new SpeechSynthesisUtterance(speakable)
  utterance.lang = options.lang ?? DEFAULT_LANGUAGE
  utterance.rate = options.rate ?? 1
  utterance.pitch = 1

  const voice = findVoice(utterance.lang)
  if (voice) utterance.voice = voice

  let finished = false
  const finish = (callback?: () => void) => {
    if (finished) return
    finished = true
    callback?.()
  }

  utterance.onstart = () => options.onStart?.()
  utterance.onend = () => finish(options.onEnd)
  utterance.onerror = (event) => {
    const error = (event as Event & { error?: string }).error
    // Cancelling to start a new reply or to listen is expected.
    if (error === 'canceled' || error === 'interrupted') return
    finish(options.onError)
  }

  window.speechSynthesis.speak(utterance)
  return true
}
