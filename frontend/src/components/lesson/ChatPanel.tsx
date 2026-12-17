import { BookOpen, FileText, Send, Sparkles, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../context/useAuth'
import type { DocumentSummary } from '../../types/document'
import type { ChatMessage } from '../../types/lesson'
import VoiceControls from './VoiceControls'

interface ChatPanelProps {
  messages: ChatMessage[]
  pending: boolean
  onSend: (message: string) => void
  /** Incremented by the whiteboard when the student clicks "Discuss in chat". */
  focusKey: number
  /** True while this panel is the visible mobile tab. */
  active: boolean
  /** Uploaded documents the tutor can answer from. */
  documents: DocumentSummary[]
  selectedDocumentId: string | null
  onSelectDocument: (documentId: string | null) => void
  /** Phase 8: spoken replies, push-to-talk and interruption. */
  voiceRepliesEnabled: boolean
  voiceRepliesSupported: boolean
  speaking: boolean
  onToggleVoiceReplies: () => void
  onStopSpeaking: () => void
  onSpeakMessage: (text: string) => void
}

const quickPrompts = ['Give me a hint', 'Show me an example', "I'm ready"]

const clockFormatter = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
})

function formatClock(isoDate: string): string {
  const date = new Date(isoDate)
  return Number.isNaN(date.getTime()) ? '' : clockFormatter.format(date)
}

export default function ChatPanel({
  messages,
  pending,
  onSend,
  focusKey,
  active,
  documents,
  selectedDocumentId,
  onSelectDocument,
  voiceRepliesEnabled,
  voiceRepliesSupported,
  speaking,
  onToggleVoiceReplies,
  onStopSpeaking,
  onSpeakMessage,
}: ChatPanelProps) {
  const { isDemo } = useAuth()
  const [draft, setDraft] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const endRef = useRef<HTMLDivElement>(null)

  // Keep the newest message in view as the conversation grows.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [messages.length, pending])

  // A panel hidden by the mobile tabs loses its scroll position. Restore it
  // when the student comes back to the conversation.
  useEffect(() => {
    if (active) endRef.current?.scrollIntoView({ block: 'end' })
  }, [active])

  // The whiteboard can send the student here when they want to answer.
  useEffect(() => {
    if (focusKey > 0) textareaRef.current?.focus()
  }, [focusKey])

  const submit = (text: string) => {
    const content = text.trim()
    if (!content || pending) return
    // Sending a message is also an interruption: stop the current reply.
    onStopSpeaking()
    onSend(content)
    setDraft('')
  }

  /**
   * Push-to-talk result.
   *
   * An empty composer sends the spoken question straight away, matching the
   * "speak your question, hear the answer" flow. If the student had already
   * typed something, append the transcript so no text is lost.
   */
  const handleTranscript = (text: string) => {
    const content = text.trim()
    if (!content) return

    if (pending || draft.trim().length > 0) {
      setDraft((current) => `${current.trimEnd()} ${content}`.trim())
      textareaRef.current?.focus()
      return
    }

    submit(content)
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-white">
      <div className="flex shrink-0 items-center gap-3 border-b border-slate-200 px-4 py-3">
        <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-emerald-300">
          <Sparkles size={17} />
          <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">Study.AI tutor</p>
          <p className="text-[11px] text-slate-500">
            {isDemo ? 'Mock replies · demo mode' : 'Gemini tutor · saved with your lesson'}
          </p>
        </div>
        <span className="ml-auto hidden rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 sm:inline">
          Online
        </span>
      </div>

      <div
        className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-5"
        aria-live="polite"
        aria-label="Lesson conversation"
      >
        {messages.map((message) => {
          const isTutor = message.role === 'tutor'

          return (
            <div
              key={message.id}
              className={`flex items-end gap-2 ${isTutor ? 'justify-start' : 'justify-end'}`}
            >
              {isTutor && (
                <span className="mb-5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-emerald-300">
                  <Sparkles size={13} />
                </span>
              )}

              <div className={`max-w-[85%] ${isTutor ? '' : 'text-right'}`}>
                <div
                  className={`whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-left text-sm leading-relaxed ${
                    isTutor
                      ? 'rounded-bl-sm bg-slate-100 text-slate-700'
                      : 'rounded-br-sm bg-emerald-600 text-white'
                  }`}
                >
                  {message.content}
                </div>

                {isTutor && message.sources && message.sources.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {message.sources.map((source) => (
                      <span
                        key={source.pageNumber}
                        title={source.snippet}
                        className="inline-flex max-w-full items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500"
                      >
                        <FileText size={10} className="shrink-0" />
                        Page {source.pageNumber}
                      </span>
                    ))}
                  </div>
                )}

                <div
                  className={`mt-1 flex items-center gap-1.5 px-1 text-[10px] text-slate-400 ${
                    isTutor ? '' : 'justify-end'
                  }`}
                >
                  <span>
                    {isTutor ? 'Tutor' : 'You'} · {formatClock(message.createdAt)}
                  </span>
                  {isTutor && voiceRepliesSupported && (
                    <button
                      type="button"
                      onClick={() => onSpeakMessage(message.content)}
                      aria-label="Read this tutor reply aloud"
                      className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 font-semibold transition hover:bg-slate-100 hover:text-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <Volume2 size={10} />
                      Listen
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}

        {pending && (
          <div className="flex items-end gap-2" aria-label="Tutor is typing">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-emerald-300">
              <Sparkles size={13} />
            </span>
            <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-3">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:120ms]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:240ms]" />
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      <div className="shrink-0 border-t border-slate-200 bg-white">
        {documents.length > 0 && (
          <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/70 px-3 py-2">
            <BookOpen size={14} className="shrink-0 text-slate-400" />
            <label
              htmlFor="chat-document"
              className="shrink-0 text-[11px] font-semibold text-slate-500"
            >
              Answer from
            </label>
            <select
              id="chat-document"
              value={selectedDocumentId ?? ''}
              onChange={(event) => onSelectDocument(event.target.value || null)}
              disabled={pending}
              className="min-w-0 flex-1 truncate rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 disabled:opacity-60"
            >
              <option value="">Lesson only</option>
              {documents.map((document) => (
                <option key={document.id} value={document.id}>
                  {document.filename}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex gap-2 overflow-x-auto px-3 pb-2 pt-3">
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => submit(prompt)}
              disabled={pending}
              className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        <VoiceControls
          onTranscript={handleTranscript}
          disabled={pending}
          voiceRepliesEnabled={voiceRepliesEnabled}
          onToggleVoiceReplies={onToggleVoiceReplies}
          speaking={speaking}
          onStopSpeaking={onStopSpeaking}
          speechOutputSupported={voiceRepliesSupported}
        />

        <form
          onSubmit={(event) => {
            event.preventDefault()
            submit(draft)
          }}
          className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
          <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-emerald-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-100">
            <textarea
              ref={textareaRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  submit(draft)
                }
              }}
              rows={2}
              maxLength={4000}
              placeholder="Ask a question, or type your answer…"
              aria-label="Message the tutor"
              className="max-h-32 min-h-[2.5rem] flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={pending || draft.trim().length === 0}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-300"
              aria-label="Send message"
            >
              <Send size={15} />
            </button>
          </div>
          <p className="mt-2 px-1 text-[10px] text-slate-400">
            {selectedDocumentId
              ? 'The tutor will search the selected document and cite page numbers.'
              : isDemo
                ? 'Enter to send · Shift + Enter for a new line. Replies are simulated.'
                : 'Enter to send · Shift + Enter for a new line. The tutor uses your recent messages as context.'}
          </p>
        </form>
      </div>
    </div>
  )
}
