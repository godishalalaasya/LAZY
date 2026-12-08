# Study.AI frontend

React + TypeScript + Vite client for Study.AI.

## Status

Phases 1–7 are complete: app shell, lesson workspace, Supabase accounts and
persistence, Gemini lesson planning/tutor/hints/answer checks, the real
whiteboard (KaTeX equations, Recharts graphs, SVG diagrams and step history),
and a document library with browser-side PDF extraction, OCR, page-aware chunks
and tutor answers with page references.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell use `npm.cmd` if `npm.ps1` is blocked by the execution
policy.

Without valid Supabase values in `.env`, the app runs in demo mode: lessons and
document text live in `sessionStorage`, and the tutor, hints and answer checks
use the small demo helpers instead of Gemini. Demo documents disappear when the
tab closes.

## Routes

- `/` — home and learning-mode cards
- `/dashboard` — progress dashboard and recent lessons
- `/documents` — upload, review and manage study material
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

## Build

```bash
npm run build
npm run lint
```
