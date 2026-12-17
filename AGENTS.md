# Study.AI — Agent Guide

> Keep this file at the repo root so every OpenCode session re-reads the project rules.

## Local environment

- This checkout runs on Windows 11 with PowerShell (the original brief mentions WSL; the app itself is platform-independent).
- `npm.ps1` is blocked by the Windows execution policy. Use `npm.cmd` instead of `npm` in shell commands.
- Project code lives in `frontend/`. The repository root is the project root.
- Build check: `cd frontend; npm.cmd run build`.

## Current status

- **Phase 1 complete:** app shell, responsive sidebar/navbar, Home, Dashboard, Settings, mock data, `.env.example`, `.gitignore`.
- **Phase 2 complete:** lesson creation form (Zod validation), immersive lesson workspace with whiteboard and mock tutor chat, mobile Whiteboard/Chat tabs, step navigation, session-only persistence in `sessionStorage`.
- **Phase 3 complete:** Supabase migration with RLS (`profiles`, `lessons`, `messages`), signup/login/logout, protected routes, editable profile preferences, lesson + message persistence, and a demo fallback when Supabase env vars are missing.
- **Phase 4 complete:** shared Deno helpers (`http`, `auth`, `schemas`, `prompts`, `llm`), `generate-lesson` + `send-message` Edge Functions with Zod-validated Gemini output and one retry, frontend `aiService`, lesson planning and tutor replies wired into the workspace, loading/error states, conversation history sent as context.
- **Phase 5 complete:** `generate-hint` + `evaluate-answer` Edge Functions, shared `_shared/lessonContext.ts` loader, mode-specific planner/teacher/hint/evaluator prompts, checkpoint UI with hints, verdict feedback, follow-up questions and a continue button, demo-mode hint/evaluation fallbacks, and checkpoint exchanges saved as normal chat messages.
- **Phase 6 complete:** real whiteboard renderers in `components/whiteboard/` (text, KaTeX equations, Recharts graphs and built-in SVG diagrams), a visited-step history drawer, graceful placeholders for unknown element types, Zod normalization for stored/demo lessons, and a lazy-loaded lesson workspace so the heavy whiteboard libraries stay out of the landing-page bundle. Whiteboard elements remain inside `lessons.lesson_state`; a separate `whiteboard_elements` table was not needed yet.
- **Phase 7 complete:** document library with PDF.js text extraction, Tesseract OCR for photos/scanned pages, editable OCR review, chunking by page with overlap, Supabase Storage + `documents`/`document_chunks` tables with RLS, PostgreSQL full-text retrieval via `match_document_chunks`, a document picker in tutor chat, and page citations stored on messages. Extraction and OCR run in the browser; `send-message` does retrieval server-side, so no `process-document` function was needed.
- **Phase 8 complete:** browser voice tutor with `services/speechRecognition.ts` (push-to-talk, interim transcript, friendly error mapping, feature detection), `services/speechSynthesis.ts` (spoken replies, Markdown/LaTeX cleanup, stop), a `useTutorVoice` hook tied to the `voiceReplies` profile preference, a per-lesson Voice on/off toggle, Stop/interrupt controls, replay buttons on tutor messages, spoken tutor replies/hints/checkpoint feedback, and a typed fallback whenever the browser lacks the Web Speech API. No backend or new dependency was needed.
- **Phase 9 complete:** exam-prep migration (`quizzes`, `quiz_attempts`, `learning_progress` with RLS), `generate-quiz` (document overview sampling, topic extraction, revision plan, validated questions, server-side save) and `save-progress` (server re-grading plus running-average mastery), shared exam schemas/prompt, frontend `examService`, Exam Prep setup/plan/quiz/results flow, Progress page, dashboard quiz stats, and demo-mode quiz/attempt/progress stores. No new dependency was needed.
- **Phase 10 complete:** installable offline PWA (`vite-plugin-pwa` manifest + Workbox service worker, generated icons via `scripts/generate-icons.mjs`, `PwaUpdatePrompt` update toast, `OfflineBanner`, install prompt in sidebar/Settings, safe-area mobile polish, and an explicit microphone permission flow with Permissions API tracking). `VITE_BASE_PATH` configures the GitHub Pages sub-path (`/LAZY/`), and `404.html` is copied for deep links.
- **Phase 11 complete:** Capacitor Android wrapper (`frontend/capacitor.config.ts`, `frontend/android/` with `appId com.studyai.app`), generated launcher icons/splash screens, Android permissions (`INTERNET`, `ACCESS_NETWORK_STATE`, optional `RECORD_AUDIO`), GitHub Actions APK build (`.github/workflows/android-release.yml`) that attaches `app-debug.apk` to version-tag releases, and GitHub Pages deploy workflow (`.github/workflows/deploy-pages.yml`).
- **Phase 12 complete:** security review in `docs/SECURITY.md`, root `ErrorBoundary`, Vitest test suite (`npm test`, 68 tests covering Zod schemas, whiteboard/lesson-state parsing, quiz grading, diagram matching, document validation and the text chunker), and CI workflow (`.github/workflows/ci.yml`).
- **Live app:** https://godishalalaasya.github.io/LAZY/ (demo mode unless repository variables configure Supabase). Releases: https://github.com/godishalalaasya/LAZY/releases (v1.0.0 includes `app-debug.apk`). No phases remain.

---

## Role

You are a senior full-stack engineer helping a solo student developer build **Study.AI**, an AI tutor web app (later packaged for Android). The developer is learning React/TypeScript, so **write clear, commented, beginner-readable code and explain what you built after each phase**. Do not generate the whole app at once.

## Working rules

1. **Work one phase at a time.** After finishing a phase, stop, summarise what you did, tell me how to test it, and wait for me to say "next phase".
2. Prefer small files and simple patterns over clever abstractions.
3. Only install a dependency when the current phase needs it.
4. Never put API keys or the Supabase service-role key in frontend code. Use `import.meta.env.VITE_*` only for the Supabase URL and anon key.
5. Never commit `.env` files. Create `.env.example` and a `.gitignore`.
6. The AI must return **structured JSON, never executable code**. Validate all AI output with Zod before rendering.
7. The dev environment is Ubuntu on WSL with 8 GB RAM. Do not suggest heavy local models or Android Studio until the final phase. (On this machine, use PowerShell + `npm.cmd`.)
8. After each phase, make sure `npm run build` passes with no TypeScript errors.
9. Ask me a question only if something blocks you; otherwise state your assumption and continue.

## Product

Four pillars:

1. **AI Tutor**: teaches, explains, asks questions, evaluates answers, gives hints without revealing answers.
2. **AI Whiteboard**: shows text, LaTeX equations, graphs and SVG diagrams from structured AI instructions.
3. **Learning Material**: upload PDFs or textbook photos, extract text, retrieve relevant sections, answer with page references.
4. **Voice Tutor**: push-to-talk speech in, spoken answers out, with a typing fallback.

Plus **Exam Prep**: extract topics from uploaded material, teach, generate quizzes, track mastery.

Three learning modes, all using ONE teaching engine with different instructions:

- **Topic**: teach from fundamentals and progress gradually.
- **Homework**: ask for the student's attempt first, then give hints.
- **Exam Prep**: follow uploaded syllabus, generate revision and tests.

## Tech stack (do not substitute)

- Frontend: React + TypeScript + Vite + Tailwind CSS (`@tailwindcss/vite`), React Router, lucide-react, Zod
- Math/graphs: KaTeX, Recharts. Whiteboard: SVG + React
- Documents: `pdfjs-dist`, `tesseract.js` (client-side)
- Backend: **Supabase Edge Functions (TypeScript/Deno)**, not FastAPI
- Database/Auth/Storage: Supabase PostgreSQL with **Row Level Security on every table**
- AI: Google **Gemini API** (free tier) called only from Edge Functions, with the key stored as a Supabase secret `GEMINI_API_KEY`. Keep the provider behind a small wrapper (`_shared/llm.ts`) so it can be swapped later.
- Voice: browser Web Speech API (SpeechRecognition + speechSynthesis) with feature detection
- Mobile: PWA first, Capacitor for Android last
- Retrieval: PostgreSQL full-text search over chunks. **No vector DB in v1.**

## Folder structure

```
ai-tutor/
├── frontend/src/
│   ├── components/  Sidebar, Navbar, ChatWindow, ChatMessage, Whiteboard,
│   │                whiteboard/ (equation, graph, diagram, unsupported),
│   │                exam/ (setup, revision plan, quiz runner, results),
│   │                FileUploader, DocumentViewer, VoiceControls
│   ├── pages/       Home, Dashboard, Lesson, Settings, Documents,
│   │                ExamPrep, Progress
│   ├── services/    supabase.ts, lessonService.ts, documentService.ts,
│   │                examService.ts, speechRecognition.ts, speechSynthesis.ts
│   ├── utils/       pdfExtractor.ts, imageOCR.ts, textChunker.ts
│   ├── types/       lesson.ts, document.ts, exam.ts
│   └── App.tsx
└── supabase/
    ├── migrations/
    └── functions/   _shared/, generate-lesson, send-message, evaluate-answer,
                     generate-hint, generate-whiteboard, process-document,
                     generate-quiz, save-progress
```

## Database schema (SQL migrations with RLS policies)

- `profiles` (id → auth.users, username, preferences jsonb)
- `lessons` (id, user_id, title, mode, subject, current_step, lesson_state jsonb, created_at)
- `messages` (id, lesson_id, role, content, created_at)
- `documents` (id, user_id, file_path, filename, created_at)
- `document_chunks` (id, document_id, page_number, content, plus a `tsvector` column with GIN index)
- `whiteboard_elements` (id, lesson_id, step_number, element_data jsonb)
- `quizzes` (id, lesson_id, questions jsonb)
- `quiz_attempts` (id, quiz_id, answers jsonb, score)
- `learning_progress` (id, user_id, topic, mastery_level)

RLS: a user may only read/write rows they own (directly or through their lesson/document). Store **lesson state separately from messages** so a lesson can resume from a specific step.

## AI contracts

Lesson response schema (validate with Zod, share the type between frontend and functions where possible):

```json
{
  "title": "string",
  "steps": [
    {
      "step": 1,
      "title": "string",
      "explanation": "string",
      "elements": [
        { "type": "text", "content": "string" },
        { "type": "equation", "content": "LaTeX string" },
        { "type": "graph", "data": [0, 1, 4, 9] },
        { "type": "diagram", "shape": "string" }
      ],
      "checkpoint_question": "string | null"
    }
  ]
}
```

Base system prompt for the teaching engine (adapt per mode):

```
You are an interactive AI teacher. Your job is to teach, not merely answer.
1. Identify the student's current knowledge level.
2. Start with prerequisite concepts when necessary.
3. Break complex topics into small steps.
4. Explain each step in simple language, with examples.
5. Write mathematics in LaTeX.
6. Ask questions to check understanding.
7. Do not immediately reveal homework answers; give hints first.
8. Correct misunderstandings politely.
9. Wait for the student's response at checkpoints.
Return ONLY valid JSON matching the lesson schema.
```

Use one model with four structured prompts: Lesson Planner, Teaching Agent, Question Evaluator, Hint Generator. Strip markdown fences before JSON parsing, retry once on invalid JSON, and return friendly errors.

## Phases

**Phase 1 — Setup + UI shell.** Vite React-TS project in `frontend/`, Tailwind, React Router, responsive sidebar/navbar, Home and Dashboard with three mode cards (Topic, Homework, Exam Prep). Mock data only. Add `.gitignore`, `.env.example`.

**Phase 2 — Lesson screen prototype.** Lesson page with chat panel and whiteboard panel side by side (stacked with tabs on mobile). Lesson creation form (subject, topic, mode, difficulty). Mock responses.

**Phase 3 — Supabase auth + persistence.** Migrations with RLS, login/signup, profiles, create/list/open lessons, save and load messages. Protected routes.

**Phase 4 — Connect Gemini.** `generate-lesson` and `send-message` Edge Functions, shared LLM wrapper, loading states, error handling, conversation history sent as context.

**Phase 5 — Teaching engine.** Step-by-step lessons, `lesson_state` with current step, `generate-hint`, `evaluate-answer`, follow-up questions, mode-specific prompts.

**Phase 6 — Whiteboard.** `Whiteboard.tsx` renders text, KaTeX equations, Recharts graphs and SVG diagrams from validated elements. Step navigation and history. Unknown element types fail gracefully.

**Phase 7 — Documents.** Upload PDFs/images with type and size validation, PDF.js text extraction, Tesseract.js OCR for scans, chunking by page/section, save to `document_chunks`, full-text retrieval of top relevant chunks, AI answers with page references. Let the student edit OCR text before saving.

**Phase 8 — Voice.** Push-to-talk, recognition, submit, spoken reply, stop/interrupt. Feature detection with a clear unsupported message; typing always available.

**Phase 9 — Exam Prep.** Topic extraction from documents, revision plan, `generate-quiz`, answer evaluation, `save-progress`, progress view.

**Phase 10 — PWA.** Manifest, icons, service worker for the app shell, mobile layout polish, microphone permission handling.

**Phase 11 — Android.** Capacitor setup, `npx cap add android`, permissions, instructions for building a test APK.

**Phase 12 — Hardening.** Security review (RLS, secrets, input validation), error states, basic tests for Zod schemas and the text chunker.

## Definition of done for every phase

- App builds and runs without TypeScript or console errors
- Short explanation of new files and concepts in plain language
- Exact commands to run and test
- A suggested Git commit message
- Stop and wait for my go-ahead

## Start now

Begin with **Phase 1 only**. First show me a short plan (files you will create), then implement it.
