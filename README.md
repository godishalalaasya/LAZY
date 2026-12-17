<div align="center">

# 🎓 Study.AI

### An AI tutor that teaches, not just answers.

Step-by-step lessons · Visual whiteboard · Voice conversations · Learns from your own notes

![React](https://img.shields.io/badge/React-TypeScript-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?logo=supabase&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini_API-4285F4?logo=google&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-Android_ready-5A0FC8?logo=pwa&logoColor=white)

[![CI](https://github.com/godishalalaasya/LAZY/actions/workflows/ci.yml/badge.svg)](https://github.com/godishalalaasya/LAZY/actions/workflows/ci.yml)
[![Deploy](https://github.com/godishalalaasya/LAZY/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/godishalalaasya/LAZY/actions/workflows/deploy-pages.yml)
[![Release](https://img.shields.io/github/v/release/godishalalaasya/LAZY?label=release)](https://github.com/godishalalaasya/LAZY/releases/latest)

**▶ Open the live web app:** <https://godishalalaasya.github.io/LAZY/>  
**📱 Download the Android APK:** [v1.0.0 `app-debug.apk`](https://github.com/godishalalaasya/LAZY/releases/download/v1.0.0/app-debug.apk)

</div>

---

## Table of contents

- [What is Study.AI?](#what-is-studyai)
- [Quick start](#quick-start)
- [Project status](#project-status)
- [Features](#features)
- [How a lesson works](#how-a-lesson-works)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Build phases](#build-phases)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [Database](#database)
- [Backend API](#backend-api)
- [Release history](#release-history)
- [License](#license)

---

## What is Study.AI?

Most AI chat tools hand you the answer. Study.AI is built to make you **understand** it.

It breaks a topic into small steps, explains each one in plain language, draws the maths on a whiteboard, asks you a question, checks your answer and gives hints instead of spoilers. You can talk to it by voice, or upload your own PDFs and textbook photos and learn directly from them.

One codebase runs as a **website**, an **installable app (PWA)** and an **Android app**.

<p align="center">
  <a href="https://godishalalaasya.github.io/LAZY/">
    <img src="docs/screenshots/home.jpg" alt="Study.AI home page" width="900">
  </a>
</p>

---

## Quick start

### Just want to try it?

1. **Open the website:** <https://godishalalaasya.github.io/LAZY/> — no account or setup needed.
2. **Install it as an app:** tap **Install app** in the sidebar (Android/Chrome/Edge), or use Share → Add to Home Screen on iPhone/iPad.
3. **Prefer Android?** Download [`app-debug.apk`](https://github.com/godishalalaasya/LAZY/releases/download/v1.0.0/app-debug.apk) from the v1.0.0 release and sideload it.

The hosted site runs in **demo mode** (no Supabase keys are stored in the repository). Lessons, documents, quizzes and mastery work for the current tab using `sessionStorage`. To connect real accounts and Gemini, follow [Getting started](#getting-started).

### Run the full app locally

```bash
git clone https://github.com/godishalalaasya/LAZY.git
cd LAZY/frontend
npm install
npm run dev
```

Add the Supabase values from [step 2](#2-add-environment-variables) to use real accounts and AI; without them the app still runs in demo mode.

---

## Project status

All 12 phases are complete. The app runs as a website, an installable PWA and an Android app, either in **demo mode** (no setup) or with a real Supabase + Gemini backend.

> **Try it now:** the [live GitHub Pages site](https://godishalalaasya.github.io/LAZY/) runs in demo mode unless the repository's `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` Actions variables are set. Demo-mode lessons, documents and quizzes are kept in `sessionStorage` for the current tab. The [v1.0.0 release](https://github.com/godishalalaasya/LAZY/releases) includes `app-debug.apk` for Android.

| Phase | What it adds | Status |
| --- | --- | --- |
| 1 | App shell, responsive layout, Home and Dashboard | ✅ Complete |
| 2 | Lesson creation form, chat and whiteboard prototype | ✅ Complete |
| 3 | Supabase accounts, profiles, saved lessons and messages | ✅ Complete |
| 4 | Gemini lesson planner (`generate-lesson`) and tutor replies (`send-message`) | ✅ Complete |
| 5 | Teaching engine: hints (`generate-hint`), answer checks (`evaluate-answer`) and follow-up questions | ✅ Complete |
| 6 | Real whiteboard: KaTeX, Recharts, SVG diagrams and step history | ✅ Complete |
| 7 | PDF/photo upload, OCR, page chunks and document-aware answers | ✅ Complete |
| 8 | Voice tutor: push-to-talk, spoken replies and interruption | ✅ Complete |
| 9 | Exam Prep: topics, revision plan, practice quizzes and mastery tracking | ✅ Complete |
| 10 | Installable PWA: manifest, icons, offline app shell, install prompt, mobile polish, microphone permission flow | ✅ Complete |
| 11 | Android app with Capacitor, permissions, launcher icons and CI APK builds | ✅ Complete |
| 12 | Security review, error boundary, Vitest suite and CI | ✅ Complete |

The feature descriptions below describe the completed product. Security notes
and accepted trade-offs are in [`docs/SECURITY.md`](./docs/SECURITY.md).

---

## Features

All features below are implemented and covered by the 12 completed phases. See
[Project status](#project-status) for the current release.

### 🧑‍🏫 AI Tutor
- Plans a lesson, then teaches one step at a time
- Checks your understanding with questions after each step
- Evaluates your answers and corrects misunderstandings politely
- Gives progressive hints without revealing the solution

### 🖍️ Interactive Whiteboard
- Renders explanations visually: text, KaTeX equations, Recharts graphs and hand-built SVG diagrams
- Built-in diagrams cover right triangles, unit circles, sine waves, number lines, process diagrams, bar charts, molecules and coordinate axes
- Step navigation plus a visited-step history drawer
- Unknown element types become a small placeholder instead of breaking the lesson
- The AI sends structured instructions, never code, so rendering is safe and predictable

### 📚 Learning Material
- Upload PDFs or photos of textbook pages, up to 10 MB
- Extracts text from digital PDFs with PDF.js and runs Tesseract OCR on photos and scanned pages
- Lets you correct OCR mistakes page by page before saving
- Splits each page into overlapping chunks and stores them with page numbers
- Finds the relevant sections for each question with PostgreSQL full-text search and answers with **page references** and source chips

### 🎙️ Voice Tutor
- Push-to-talk: speak your question, hear the answer
- Spoken tutor replies, hints and checkpoint feedback
- Interrupt the tutor at any time with Stop, the microphone, or a new message
- Text input is always available as a fallback; browsers without the Web Speech API get a clear message

### 📝 Exam Preparation
- Extracts chapters and topics from a PDF or a focus topic
- Builds a short revision plan with concrete, timed sessions
- Opens a focused exam-prep lesson for any extracted topic
- Generates multiple-choice practice quizzes with explanations
- Grades each attempt and tracks mastery per topic
- Shows the weakest topics first, with recent quiz history

### Three learning modes, one teaching engine

| Mode | How it behaves |
| --- | --- |
| **Topic** | Teaches from fundamentals and builds up gradually |
| **Homework** | Asks for your attempt first, then gives hints |
| **Exam Prep** | Follows your uploaded syllabus, revises and tests |

---

## How a lesson works

```
Student asks a question or picks a topic
            │
            ▼
   Lesson Planner creates a step-by-step plan
            │
            ▼
   Teaching Agent explains Step 1  ──►  Whiteboard draws it
            │
            ▼
   Checkpoint question
            │
     ┌──────┴───────┐
  Correct         Stuck / wrong
     │                │
 Next step     Hint Generator → try again
```

Lesson progress is stored separately from chat messages, so you can close the app and resume from the exact step you left.

Uploaded documents follow the same idea. The browser extracts the text and splits
each page into overlapping chunks. When you pick a document in the tutor chat,
`send-message` searches those chunks with PostgreSQL full-text search, adds the
best pages to the prompt, and saves the page numbers as source chips
under the reply. Nothing about the original file is sent to Gemini — only the
few matching extracts.

The whiteboard takes four structured element types: `text`, `equation`, `graph` and
`diagram`. Equations are typeset with KaTeX, graphs with Recharts, and diagram
descriptions are matched to safe, hand-built SVG drawings — the AI never sends
code. If one element is malformed or uses a type the app does not know yet, it
becomes a small placeholder and the rest of the lesson still works. The **History**
button lists the steps you have already visited, while the dots in the footer let
you move around the whole lesson.

Exam Prep uses the same teaching engine in a different shape. `generate-quiz`
samples pages across the selected document (or uses a typed topic), asks Gemini
for the key topics, a revision plan and a quiz in one structured response, then
saves the quiz before returning it. When the student submits, `save-progress`
grades every answer against the stored correct options, records the attempt and
moves a running mastery average for each topic. The browser grades the same quiz
locally so the results screen appears instantly; the server result is the one
that is stored.

---

## Tech stack

| Area | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Routing and validation | React Router, Zod |
| Backend | Supabase Edge Functions (TypeScript / Deno) |
| Database, auth, storage | Supabase (PostgreSQL with Row Level Security) |
| AI | Google Gemini API (behind a swappable wrapper) |
| Documents | PDF.js, Tesseract.js |
| Maths and graphs | KaTeX, Recharts |
| Whiteboard | SVG + React |
| Voice | Web Speech API |
| Mobile | Installable PWA + Capacitor Android wrapper |
| Hosting | GitHub Pages (frontend), GitHub Actions (APK builds) |

---

## Architecture

```
┌───────────────────────────────────────────────┐
│               React PWA (Vite)                │
│  Chat · Whiteboard · Voice · File upload      │
└───────────────┬───────────────────────────────┘
                │
┌───────────────▼───────────────────────────────┐
│            Supabase Edge Functions            │
│  Lesson planner · Tutor · Evaluator · Hints   │
│  Document processing · Quiz generation        │
└───────┬───────────────────────────┬───────────┘
        │                           │
┌───────▼────────┐        ┌─────────▼───────────┐
│  Gemini API    │        │  Supabase           │
│  (AI engine)   │        │  Postgres · Auth ·  │
└────────────────┘        │  Storage            │
                          └─────────────────────┘
```

**Design principles**

- **Structured output only.** The AI returns JSON that is validated with Zod before anything is displayed.
- **One model, four prompts.** Planner, teacher, evaluator and hint generator share one model instead of separate agents.
- **Keys stay on the server.** The Gemini key lives in Supabase secrets and is never sent to the browser.
- **Swappable AI provider.** All model calls go through one wrapper, so changing provider does not touch the rest of the app.
- **Simple retrieval first.** Document search uses PostgreSQL full-text search before any vector database is considered.

---

## Build phases

The project is built as 12 independent phases. Each phase ends with something you can run and test.

### Phase 1: Project setup ✅
Create the React + TypeScript + Vite project, add Tailwind and routing, and build the responsive layout with sidebar and navbar.
**Result:** a working app shell.

### Phase 2: Lesson screen prototype ✅
Build the home page, dashboard, lesson creation form, chat panel and whiteboard panel using mock data.
**Result:** a clickable prototype.

### Phase 3: Accounts and database ✅
Create the Supabase project, schema and security policies. Add signup, login, profiles, saved lessons and stored messages.
**Result:** persistent student accounts.

### Phase 4: Connect the AI ✅
Add the Gemini wrapper and the first Edge Functions. Handle conversation history, loading states and errors.
**Result:** a working AI chat.

### Phase 5: Teaching engine ✅
Add checkpoint hints, structured answer feedback, follow-up questions and mode-specific teaching prompts.
**Result:** an AI that checks understanding before moving on.

### Phase 6: Whiteboard ✅
Render text, KaTeX equations, Recharts graphs and SVG diagrams from validated AI output, add a visited-step history drawer and handle unknown element types gracefully.
**Result:** visual explanations that stay readable even when one element is malformed or from a newer version.

### Phase 7: Learning material ✅
Upload PDFs and photos, extract text with PDF.js, run Tesseract OCR on scans, review the text, split it into page-aware chunks and retrieve the best passages for each tutor reply.
**Result:** a tutor that understands your notes and cites page numbers, with a browser-only extraction step that keeps files private.

### Phase 8: Voice ✅
Add push-to-talk speech recognition, spoken tutor replies, a per-lesson voice toggle, replay buttons and stop/interrupt controls, with feature detection and a typed fallback.
**Result:** a tutor you can talk to in supported browsers, while every lesson still works with the keyboard.

### Phase 9: Exam preparation ✅
Extract topics from a document, build a revision plan, generate a multiple-choice quiz, grade it on the server and track mastery per topic.
**Result:** a complete exam prep flow and a progress page, plus demo-mode fallbacks.

### Phase 10: Installable web app ✅
Add the manifest, generated icons, an offline app shell with update prompt, install buttons, notched-phone safe-area polish and an explicit microphone permission flow.
**Result:** an installable PWA published at <https://godishalalaasya.github.io/LAZY/>.

### Phase 11: Android app ✅
Wrap the same build with Capacitor, add Android permissions and generated launcher/splash icons, and build the debug APK automatically in GitHub Actions.
**Result:** an Android build attached to each version release.

### Phase 12: Hardening and release ✅
Review RLS, secrets and input validation, add an app error boundary, write Vitest tests for the Zod schemas and text chunker, and add CI checks for lint, tests and build.
**Result:** a tested, documented v1.0.0 release.

---

## Getting started

### Requirements

- Node.js (LTS), npm and Git
- A [Supabase](https://supabase.com) account
- A Gemini API key from [Google AI Studio](https://aistudio.google.com)

Only the local/self-hosted setup needs Supabase and Gemini. The hosted demo and
the Android APK work without them.

### 1. Clone and install

```bash
git clone https://github.com/godishalalaasya/LAZY.git
cd LAZY/frontend
npm install
```

### 2. Add environment variables

Create `frontend/.env`:

```env
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key
```

If you skip this step the app still runs in **demo mode** — no accounts, and lessons only last for the current browser tab. That is useful for reviewing the UI before creating a Supabase project.

### 3. Set up the database

There are three migrations. Run them **in order**:

1. [`20261207000000_phase3_auth_and_lessons.sql`](./supabase/migrations/20261207000000_phase3_auth_and_lessons.sql) creates `profiles`, `lessons` and `messages` with Row Level Security.
2. [`20261208000000_phase7_documents.sql`](./supabase/migrations/20261208000000_phase7_documents.sql) creates `documents`, `document_chunks`, the full-text search function, the private `documents` Storage bucket and its policies, and adds page citations to messages.
3. [`20261208120000_phase9_exam_prep.sql`](./supabase/migrations/20261208120000_phase9_exam_prep.sql) creates `quizzes`, `quiz_attempts` and `learning_progress` with their RLS policies and indexes.

Paste each file into the Supabase **SQL Editor**, or use the CLI:

```bash
npx supabase init          # once, creates supabase/config.toml
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

Full instructions, auth settings, storage policies and a policy walkthrough: [`supabase/README.md`](./supabase/README.md).

### 4. Deploy the backend functions

If you used the SQL Editor for step 3, run the CLI setup once first:

```bash
npx supabase init
npx supabase link --project-ref <your-project-ref>
```

Store the Gemini key as a server-side secret, then deploy the six functions:

```bash
npx supabase secrets set GEMINI_API_KEY=your-gemini-key
npx supabase functions deploy generate-lesson
npx supabase functions deploy send-message
npx supabase functions deploy generate-hint
npx supabase functions deploy evaluate-answer
npx supabase functions deploy generate-quiz
npx supabase functions deploy save-progress
```

The model defaults to `gemini-2.5-flash`; override it with an optional secret:

```bash
npx supabase secrets set GEMINI_MODEL=gemini-2.5-flash
```

Each function verifies the student's Supabase token before calling Gemini, so
they must be deployed normally (JWT verification stays on). Phase 7 adds no new
function, but **redeploy `send-message`** so document retrieval and page citations
are live. Phase 9 adds `generate-quiz` and `save-progress`, so redeploy both.
Full instructions, local testing and the request/response contracts are
in [`supabase/README.md`](./supabase/README.md).

### 5. Start the app

```bash
npm run dev
```

Open the URL shown in your terminal.

### 6. Try the whiteboard

No Supabase account is needed for this check. In the dashboard, open
**Understanding Double Integration**:

1. **Step 1** shows a typeset KaTeX integral and a number-line diagram.
2. **Step 2** shows a LaTeX fraction with square brackets.
3. **Step 4** shows a coordinate-axes SVG diagram.
4. **Step 5** shows a Recharts graph with a tooltip.

Move forward a few steps and press **History** in the whiteboard header. It shows
the steps you have already visited, and clicking one jumps back without spoiling
future step titles.

To see the graceful fallback, open DevTools → **Application** → **Session
Storage** → `study-ai:lesson:double-integration`, change an equation to broken
LaTeX such as `\frac{`, or add an element with `"type": "video"`, then reload.
Only that item should show a fallback; the rest of the step still works.

### 7. Try documents

1. Open **Documents** in the sidebar.
2. Upload a digital PDF (under 10 MB). The text is read in your browser; review it page by page and fix any mistakes.
3. Save it to the library, then open a lesson and pick the document under **Answer from** in the chat footer.
4. Ask a question about the document. The reply should mention a page, and the page chips under the message show the source extracts.

A photo (PNG, JPG or WebP) uses Tesseract OCR, which downloads English language
data on first use. A scanned PDF does the same page by page. Both need a network
connection and may take a few seconds.

In demo mode the extracted text lives in `sessionStorage`, so it disappears when
the tab closes. With Supabase configured, the original file goes into the private
`documents` bucket and the chunks go into `document_chunks` with RLS.

### 8. Try Exam Prep

1. Open **Exam Prep** in the sidebar.
2. Pick an uploaded document, or leave the material on “No document” and type a focus topic.
3. Choose the subject, level and quiz length, then press **Build revision plan**.
4. Review the key topics and the revision plan, then press **Start the quiz**.
5. Answer every question and press **See results**. The score appears immediately; the explanations show why each answer is right or wrong.
6. Open **Progress** to see the mastery bars and the attempt history.

In demo mode the app uses a short built-in revision-skills quiz and keeps quizzes,
attempts and mastery in `sessionStorage`. With Supabase configured, the quiz is
stored in `quizzes`, each attempt in `quiz_attempts`, and mastery in
`learning_progress`. If the quiz is generated but saving the progress fails, the
results screen keeps your score and offers a retry button.

### 9. Install as an app (PWA)

The production build includes a web manifest and service worker. After the
first visit the app shell opens offline and shows an offline banner; lessons and
AI replies still need a connection.

- **Android Chrome/Edge:** open the site, tap the **Install app** button in the
  sidebar or Settings (or the browser's menu → Install app).
- **iPhone/iPad Safari:** Share → Add to Home Screen.
- **Desktop Chrome/Edge:** install icon in the address bar, or Settings → Install the app.

To verify locally, run `npm run build` and `npm run preview` in `frontend/`, then
open the preview URL, install, and switch DevTools → Network → Offline.

### 10. Android APK

The ready-made debug APK is attached to the [latest release](https://github.com/godishalalaasya/LAZY/releases).
On the phone, open the APK link, allow "install unknown apps" for the browser
when prompted, and install. The debug APK is for testing and sideloading.

To build it yourself (requires Java 21 and the Android SDK):

```bash
cd frontend
npm install
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

The APK is written to `frontend/android/app/build/outputs/apk/debug/app-debug.apk`.
Without a local Android SDK, push a version tag such as `v1.0.0` and the
`Android APK` GitHub Actions workflow builds it on `ubuntu-latest` and attaches
it to the release. `RECORD_AUDIO` is declared as an optional permission; voice
input falls back to typing in the Android WebView because WebView does not
expose the browser Web Speech recognition API.

### 11. Tests and CI

```bash
cd frontend
npm run lint      # oxlint
npm test          # Vitest (68 tests)
npm run build     # TypeScript + production build + service worker
```

GitHub Actions runs the same checks on every push (`.github/workflows/ci.yml`),
deploys the GitHub Pages site from `main` (`.github/workflows/deploy-pages.yml`)
and builds the APK for version tags (`.github/workflows/android-release.yml`).
To enable real accounts on the live site, add repository variables
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under
**Settings → Secrets and variables → Actions → Variables**; never add the Gemini
key there because it belongs in Supabase secrets.

---

## Project structure

```
study-ai/
├── frontend/
│   └── src/
│       ├── components/    Layout, Sidebar, Navbar, ProtectedRoute, lesson panels,
│       │                  whiteboard/ (KaTeX, Recharts, SVG diagrams),
│       │                  exam/ (setup, revision plan, quiz runner, results),
│       │                  FileUploader, DocumentViewer
│       ├── context/       AuthProvider, auth context, useAuth hook
│       ├── hooks/         useTutorVoice (spoken replies + interruption)
│       ├── pages/         Home, Dashboard, Documents, ExamPrep, Progress,
│       │                  LessonWorkspace, NewLesson, Settings, Auth
│       ├── services/      supabase, aiService, authService, lessonService,
│       │                  documentService, examService, speechRecognition,
│       │                  speechSynthesis
│       ├── lib/           env, AI/lesson/whiteboard/document/exam Zod schemas,
│       │                  quiz grading, demo stores, date and teaching helpers
│       ├── utils/         pdfExtractor, imageOCR, textChunker
│       ├── types/         lesson, document, exam, profile and database row types
│       └── App.tsx
│   ├── android/           Capacitor native Android project
│   ├── capacitor.config.ts
│   ├── scripts/           generate-icons.mjs (PWA + Android source icons)
│   └── public/icons/      Generated PWA icons
├── supabase/
│   ├── migrations/        Database schema, storage policies and indexes
│   ├── functions/         Shared helpers + generate-lesson, send-message,
│   │                      generate-hint, evaluate-answer, generate-quiz,
│   │                      save-progress
│   └── README.md          Supabase setup guide
├── .github/workflows/     CI, GitHub Pages deploy and Android APK build
├── docs/SECURITY.md       Security review and accepted trade-offs
├── README.md
└── AGENTS.md
```

---

## Database

| Table | Purpose |
| --- | --- |
| `profiles` | Student account details and preferences |
| `lessons` | Lessons with mode, subject and current step |
| `messages` | Chat history for each lesson |
| `documents` | Uploaded files and their metadata |
| `document_chunks` | Page-aware searchable text with a generated `tsvector` and GIN index |
| `whiteboard_elements` | Reserved for a later split; whiteboard content stays in `lessons.lesson_state` |
| `quizzes` | Generated practice quizzes with topics, revision plan and questions |
| `quiz_attempts` | Completed attempts with graded answers and score |
| `learning_progress` | Mastery level for each topic, updated after every attempt |

Phase 3 ships the first three tables. Phase 7 adds `documents` and
`document_chunks`, plus a private `documents` Storage bucket. Phase 9 adds
`quizzes`, `quiz_attempts` and `learning_progress`. Whiteboard content stays in
`lessons.lesson_state`. Row Level Security is enabled on every table, so each
student can only see their own data; Storage policies check that the first folder
in the object path is the student's user id. Lesson steps live in
`lessons.lesson_state` (validated with Zod) and are stored separately from chat
messages, so a lesson can resume at an exact step.

Quizzes can link to a lesson or a document, but both links are optional, so a
student can build one from a typed topic. `save-progress` reads the stored
correct answers and writes `quiz_attempts`; the browser never decides the saved
score. Mastery is a running average per topic, weighted by the number of
attempts, so one early quiz cannot pin a topic at 100% forever.

Document search uses the `match_document_chunks` SQL function with
`websearch_to_tsquery`. It is a `security invoker` function, so the caller's RLS
policies still decide which chunks are visible. No vector database is needed.

---

## Backend API

| Function | Purpose |
| --- | --- |
| `generate-lesson` | Creates a lesson plan |
| `send-message` | Handles student questions; with `documentId`, retrieves matching pages and returns citations |
| `evaluate-answer` | Checks student answers |
| `generate-hint` | Gives a clue without the answer |
| `generate-whiteboard` | Not needed; `generate-lesson` already returns whiteboard elements |
| `process-document` | Not needed in v1; extraction and OCR run in the browser |
| `generate-quiz` | Extracts topics, writes a revision plan and saves a practice quiz |
| `save-progress` | Grades an attempt against the stored quiz and updates mastery |

Phase 4 ships `generate-lesson` and `send-message`; Phase 5 adds
`generate-hint` and `evaluate-answer`. Phase 6 needed no new function: the planner
already returns the whiteboard element contract. The frontend and the shared
stored-state schema now turn unknown or malformed element types into safe
placeholders, so a lesson made by a newer version can still load and use hints.

Phase 7 also needs no new Edge Function. PDF.js and Tesseract run in the browser,
and `send-message` calls `match_document_chunks` with the student's token before
prompting Gemini. The model is told to cite pages like `(p. 3)`; the function
returns a validated `sources` list that the UI turns into page chips. Every
function checks the student's token first, so only signed-in users can call the
AI or search their own documents. Checkpoint feedback is saved as ordinary chat
messages, which gives the next tutor reply useful context.

Phase 9 adds `generate-quiz` and `save-progress`. `generate-quiz` reads a sample
of pages spread across the chosen document (not a keyword search), validates
Gemini's topics, plan and questions with Zod, renumbers the questions and saves
the quiz itself. Saving on the server keeps the correct answers out of the
browser's storage and means a slow AI response is never lost between generation
and saving. `save-progress` reloads that quiz under RLS, grades every question
again, inserts a `quiz_attempts` row, then updates `learning_progress` for each
topic with a running average. Answers are limited to one of the four option
indexes, so the endpoint cannot be used to write arbitrary progress data.

**Example request to `generate-lesson`**

```json
{
  "mode": "topic",
  "subject": "Mathematics",
  "topic": "Double Integration",
  "difficulty": "beginner"
}
```

**Example response (shortened)**

```json
{
  "title": "Understanding Double Integration",
  "steps": [
    {
      "step": 1,
      "title": "From single to double integrals",
      "explanation": "A single integral adds up thin slices along a line...",
      "elements": [
        { "type": "text", "content": "Integration is the reverse of differentiation." },
        { "type": "equation", "content": "\\int x^2\\,dx = \\frac{x^3}{3} + C" }
      ],
      "checkpoint_question": "What is the integral of 2x?"
    }
  ]
}
```

**Example request to `generate-hint`**

```json
{ "lessonId": "3f1b5c2a-6d4e-4f7a-9b8c-1d2e3f4a5b6c", "stepNumber": 2 }
```

**Example request to `evaluate-answer`**

```json
{
  "lessonId": "3f1b5c2a-6d4e-4f7a-9b8c-1d2e3f4a5b6c",
  "stepNumber": 2,
  "answer": "Integrate with respect to y first, treating x as a constant."
}
```

**Example evaluation response**

```json
{
  "verdict": "correct",
  "feedback": "Exactly — the inner differential tells you which variable to integrate first.",
  "hint": null,
  "follow_up_question": "What happens to x while you integrate with respect to y?",
  "can_advance": true
}
```

**Example request to `send-message` with a document**

```json
{
  "lessonId": "3f1b5c2a-6d4e-4f7a-9b8c-1d2e3f4a5b6c",
  "message": "What does the chapter say about the inner integral?",
  "documentId": "9c8b7a65-4d3e-4f21-8a90-123456789abc"
}
```

**Example response with page citations**

```json
{
  "reply": "Your notes define the inner integral on p. 4: integrate with respect to one variable while holding the other constant. Which variable does the inner differential use?",
  "sources": [
    {
      "pageNumber": 4,
      "snippet": "Work from the inside out: the inner integral treats the other variable as a constant."
    }
  ]
}
```

`documentId` is optional. Without it, the tutor behaves exactly as before. The
`sources` array is built by the server from the retrieved passages, not written
by the model, so a citation can only point at text that actually exists in the
student's document.

**Example request to `generate-quiz`**

```json
{
  "documentId": "9c8b7a65-4d3e-4f21-8a90-123456789abc",
  "topic": "Chapters 3–5",
  "subject": "Mathematics",
  "difficulty": "intermediate",
  "questionCount": 8
}
```

`documentId` and `topic` are both optional, but at least one is required. The
response contains the saved quiz id plus camelCase `topics`, `revisionPlan` and
`questions`. Each question has exactly four options, a 0-based `correctIndex`
and an explanation. The frontend validates that response again with Zod.

**Example request to `save-progress`**

```json
{
  "quizId": "4a2f8c1e-7b3d-4e6f-9a10-0b1c2d3e4f50",
  "answers": [
    { "questionId": "q1", "selectedIndex": 2 },
    { "questionId": "q2", "selectedIndex": 0 }
  ]
}
```

**Example response**

```json
{
  "score": 1,
  "total": 2,
  "percentage": 50,
  "progress": [
    {
      "topic": "Integration order",
      "subject": "Mathematics",
      "masteryLevel": 50,
      "attempts": 1,
      "correct": 1,
      "updatedAt": "2026-12-08T12:00:00.000Z"
    }
  ]
}
```

The quiz is generated and saved in one call, so `generate-quiz` needs the Phase 9
migration. If the function returns a save error, run the migration and try again.

The app uses `can_advance` to show a **Continue** button. `verdict` is one of
`correct`, `partial` or `incorrect`; a partial answer can still advance when the
core idea is sound. The UI adds the feedback to the chat and keeps the student
on the step when it is not good enough.

---

## Release history

| Release | Date | Highlights |
| --- | --- | --- |
| [v1.0.0](https://github.com/godishalalaasya/LAZY/releases/tag/v1.0.0) | 17 Dec 2026 | Live website + installable PWA, Android APK, security review, 68 tests and CI. **Latest** |
| [v0.7.0](https://github.com/godishalalaasya/LAZY/releases/tag/v0.7.0) | 8 Dec 2026 | Document library, PDF/OCR extraction and tutor answers with page citations |

The [v1.0.0 release](https://github.com/godishalalaasya/LAZY/releases/tag/v1.0.0)
includes the debug-signed `app-debug.apk` (Android 8.0+). The web app is
deployed automatically from `main` by GitHub Actions.

---

## License

Released under the MIT License. See the `LICENSE` file for details.
