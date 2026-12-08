# Study.AI frontend

React + TypeScript + Vite client for Study.AI.

## Status

Phases 1–9 are complete: app shell, lesson workspace, Supabase accounts and
persistence, Gemini lesson planning/tutor/hints/answer checks, the real
whiteboard (KaTeX equations, Recharts graphs, SVG diagrams and step history),
a document library with browser-side PDF extraction, OCR, page-aware chunks
and tutor answers with page references, a browser voice tutor with
push-to-talk and spoken replies, and Exam Prep with revision plans, quizzes
and per-topic mastery tracking.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell use `npm.cmd` if `npm.ps1` is blocked by the execution
policy.

Without valid Supabase values in `.env`, the app runs in demo mode: lessons,
document text, quizzes and mastery live in `sessionStorage`, and the tutor,
hints and answer checks use the small demo helpers instead of Gemini. Demo data
disappears when the tab closes.

## Routes

- `/` — home and learning-mode cards
- `/dashboard` — progress dashboard and recent lessons
- `/documents` — upload, review and manage study material
- `/exam` — build a revision plan and take a practice quiz
- `/progress` — topic mastery and recent quiz attempts
- `/lessons/new?mode=topic|homework|exam` — lesson creation form
- `/lessons/:lessonId` — immersive whiteboard + tutor chat workspace
- `/settings` — profile and preferences

## Whiteboard

The lesson workspace renders four validated element types:

| Type | Renderer |
| --- | --- |
| `text` | Plain paragraph |
| `equation` | KaTeX display maths |
| `graph` | Recharts area/line chart from a list of values |
| `diagram` | Hand-built SVG drawing chosen from the description |

Built-in diagrams are matched by keywords: right triangle, unit circle, sine
wave, number line, process diagram, bar chart, molecule and coordinate axes.
Anything else shows the description in a tidy placeholder. Unknown element types
also become a placeholder instead of breaking the page.

The workspace is lazy-loaded, so KaTeX and Recharts are only downloaded when a
lesson is opened.

## Documents

The documents page accepts PDFs and PNG/JPG/WebP photos under 10 MB.

1. **Extract** — `utils/pdfExtractor.ts` reads digital PDF text with PDF.js. A
   page with almost no text is rendered to a canvas and passed to Tesseract.
   Photos are OCR'd directly by `utils/imageOCR.ts`. Both libraries are loaded
   with dynamic imports, so they are not part of the first page load.
2. **Review** — `DocumentViewer` shows one editable box per page so OCR mistakes
   can be fixed before saving. Pages can also be removed.
3. **Chunk** — `utils/textChunker.ts` cleans the text and splits it into chunks of
   at most 900 characters with a 120-character overlap. Each chunk keeps its
   page number. `groupChunksIntoPages` reverses the overlap for the read-only
   viewer.
4. **Save** — with Supabase configured, the original file goes to the private
   `documents` bucket and the chunks go to `document_chunks`. In demo mode both
   are kept in `sessionStorage`.
5. **Ask** — the chat footer has an **Answer from** picker. `send-message`
   retrieves the best pages server-side and returns `sources`; the replies show
   one page chip per page. Demo mode uses a small local keyword search.

OCR downloads English language data on first use (from the Tesseract CDN), so it
needs a network connection. A scanned PDF is OCR'd page by page and the first 60
pages are processed; the UI says when a file was truncated.

## Voice

The lesson chat has a **Hold to talk** button. Holding it records one question
with `services/speechRecognition.ts`; releasing stops and sends the transcript.
While the button is held, a live interim transcript appears above the composer.
If the student had already typed a draft, the spoken words are appended to it
instead of being sent, so nothing is lost. The mic is disabled while the tutor
is replying.

Tutor replies, hints and checkpoint feedback are read aloud with
`services/speechSynthesis.ts` when **Replies on** is active. The default comes
from the `voiceReplies` profile preference; the chat toggle only changes the
current lesson. Every tutor bubble also has a **Listen** button, and speech can
be interrupted with **Stop** in the chat bar or the lesson header, by holding
the mic, or by sending a new message. Markdown and LaTeX are simplified before
speaking (for example `\frac{a}{b}` becomes "a over b") in `toSpeakableText`.

Support differs by browser. Chrome and Edge have both recognition and
synthesis; recent Safari supports both with prefixed APIs; Firefox has synthesis
but no recognition. `VoiceControls` detects this and shows a clear note, while
the text box always remains usable. In Chrome, speech recognition uses the
browser vendor's online service, so the microphone audio may leave the device;
typing avoids that.

The per-lesson voice toggle is not saved. To turn spoken replies off by default,
use Settings → Learning preferences → Spoken replies.

## Exam Prep

The sidebar's **Exam Prep** page runs a four-step flow:

1. **Setup** — choose a document or type a focus topic, plus subject, level and
   quiz length (5, 8 or 10 questions).
2. **Revision plan** — the AI extracts key topics with priorities and source
   pages, then writes a short plan of timed sessions with concrete tasks. Each
   topic has a **Teach this topic** link that opens a focused Exam Prep lesson
   with the subject and topic already filled in.
3. **Quiz** — one multiple-choice question at a time, with progress dots and a
   check that every question is answered before submitting.
4. **Results** — score, per-topic breakdown, every correct answer and an
   explanation. The attempt can be retaken with the same questions or a new plan
   can be generated.

`generate-quiz` saves the quiz on the server, and `save-progress` grades the
answers again before writing the attempt. The browser's local grade is only used
to show results immediately. Mastery is a running average per topic, so the
**Progress** page and the dashboard move gradually instead of jumping after one
quiz. The Progress page lists the weakest topics first and shows recent attempts.

Demo mode uses `lib/demoExam.ts`, a short built-in quiz about revision skills,
and `lib/demoExamStore.ts`, which keeps quizzes, attempts and mastery in
`sessionStorage`. It is clearly labelled so it is not mistaken for an AI reading
of the student's PDF.

## Build

```bash
npm run build
npm run lint
```
