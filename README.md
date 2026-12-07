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

</div>

---

## Table of contents

- [What is Study.AI?](#what-is-studyai)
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
- [License](#license)

---

## What is Study.AI?

Most AI chat tools hand you the answer. Study.AI is built to make you **understand** it.

It breaks a topic into small steps, explains each one in plain language, draws the maths on a whiteboard, asks you a question, checks your answer and gives hints instead of spoilers. You can talk to it by voice, or upload your own PDFs and textbook photos and learn directly from them.

One codebase runs as a **website**, an **installable app (PWA)** and an **Android app**.

---

## Project status

The app is being built in 12 phases. Phases 1–5 are complete and the app runs today in either **demo mode** (no setup) or with a real Supabase + Gemini backend.

| Phase | What it adds | Status |
| --- | --- | --- |
| 1 | App shell, responsive layout, Home and Dashboard | ✅ Complete |
| 2 | Lesson creation form, chat and whiteboard prototype | ✅ Complete |
| 3 | Supabase accounts, profiles, saved lessons and messages | ✅ Complete |
| 4 | Gemini lesson planner (`generate-lesson`) and tutor replies (`send-message`) | ✅ Complete |
| 5 | Teaching engine: hints (`generate-hint`), answer checks (`evaluate-answer`) and follow-up questions | ✅ Complete |
| 6 | Real whiteboard rendering with KaTeX and Recharts | ⏳ Next |
| 7 | PDF/photo upload, OCR and document-aware answers | Planned |
| 8 | Voice tutor | Planned |
| 9 | Exam Prep, quizzes and mastery tracking | Planned |
| 10 | Installable PWA | Planned |
| 11 | Android build with Capacitor | Planned |
| 12 | Security review, tests and performance polish | Planned |

The feature descriptions below show the target product. Anything not yet marked
complete in the table above arrives in its phase.

---

## Features

This is the target feature set. See [Project status](#project-status) for what is
live today.

### 🧑‍🏫 AI Tutor
- Plans a lesson, then teaches one step at a time
- Checks your understanding with questions after each step
- Evaluates your answers and corrects misunderstandings politely
- Gives progressive hints without revealing the solution

### 🖍️ Interactive Whiteboard
- Renders explanations visually: text, LaTeX equations, graphs and SVG diagrams
- Step navigation and whiteboard history
- The AI sends structured instructions, never code, so rendering is safe and predictable

### 📚 Learning Material
- Upload PDFs or photos of textbook pages
- Extracts text from digital PDFs and runs OCR on scans
- Finds the relevant sections for each question and answers with **page references**
- Lets you correct OCR mistakes before using the text

### 🎙️ Voice Tutor
- Push-to-talk: speak your question, hear the answer
- Interrupt the tutor at any time
- Text input is always available as a fallback

### 📝 Exam Preparation
- Extracts chapters and topics from your study material
- Teaches each topic, then generates practice questions
- Evaluates answers and tracks mastery per topic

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
| Mobile | PWA, then Capacitor for Android |
| Hosting | Vercel |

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

### Phase 6: Whiteboard
Render text, equations, graphs and SVG diagrams from validated AI output, with step navigation and history.
**Result:** visual explanations.

### Phase 7: Learning material
Upload PDFs and images, extract text, run OCR, split into sections and retrieve relevant parts for answers.
**Result:** a tutor that understands your notes.

### Phase 8: Voice
Add the microphone interface, speech recognition, spoken answers and interruption handling.
**Result:** a voice-enabled tutor.

### Phase 9: Exam preparation
Extract topics, build revision plans, generate quizzes, evaluate answers and track progress.
**Result:** a complete exam prep mode.

### Phase 10: Installable web app
Add the manifest, icons, offline app shell, mobile layouts and microphone permission handling.
**Result:** an installable PWA.

### Phase 11: Android app
Wrap the PWA with Capacitor, set up permissions and generate a test APK.
**Result:** an Android build.

### Phase 12: Polish and release
Fix bugs, review security, test AI response quality, improve performance and finish the documentation.
**Result:** a release-ready project.

---

## Getting started

### Requirements

- Node.js (LTS), npm and Git
- A [Supabase](https://supabase.com) account
- A Gemini API key from [Google AI Studio](https://aistudio.google.com)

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

The Phase 3 migration creates `profiles`, `lessons` and `messages` with Row Level Security. You can paste it into the Supabase **SQL Editor**, or use the CLI:

```bash
npx supabase init          # once, creates supabase/config.toml
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

Full instructions, auth settings and a policy walkthrough: [`supabase/README.md`](./supabase/README.md).

### 4. Deploy the backend functions

If you used the SQL Editor for step 3, run the CLI setup once first:

```bash
npx supabase init
npx supabase link --project-ref <your-project-ref>
```

Store the Gemini key as a server-side secret, then deploy the four functions:

```bash
npx supabase secrets set GEMINI_API_KEY=your-gemini-key
npx supabase functions deploy generate-lesson
npx supabase functions deploy send-message
npx supabase functions deploy generate-hint
npx supabase functions deploy evaluate-answer
```

The model defaults to `gemini-2.5-flash`; override it with an optional secret:

```bash
npx supabase secrets set GEMINI_MODEL=gemini-2.5-flash
```

Each function verifies the student's Supabase token before calling Gemini, so
they must be deployed normally (JWT verification stays on). Full instructions,
local testing and the request/response contracts are in
[`supabase/README.md`](./supabase/README.md).

### 5. Start the app

```bash
npm run dev
```

Open the URL shown in your terminal.

### Build for Android

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init
npm run build
npx cap add android
npx cap sync
npx cap open android
```

Requires Android Studio and the Android SDK.

---

## Project structure

```
study-ai/
├── frontend/
│   └── src/
│       ├── components/    Layout, Sidebar, Navbar, ProtectedRoute, lesson panels
│       ├── context/       AuthProvider, auth context, useAuth hook
│       ├── pages/         Home, Dashboard, LessonWorkspace, NewLesson,
│       │                  Settings, Auth (login + signup)
│       ├── services/      supabase, aiService, authService, lessonService
│       ├── lib/           env, AI/lesson Zod schemas, demo store, date helpers
│       ├── types/         lesson, profile and database row types
│       └── App.tsx
├── supabase/
│   ├── migrations/        Database schema and security policies
│   ├── functions/         Shared helpers + generate-lesson, send-message,
│   │                      generate-hint, evaluate-answer
│   └── README.md          Supabase setup guide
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
| `documents` | Uploaded files *(Phase 7)* |
| `document_chunks` | Searchable text sections with page numbers *(Phase 7)* |
| `whiteboard_elements` | Whiteboard content for each lesson step *(Phase 6)* |
| `quizzes` | Generated practice questions *(Phase 9)* |
| `quiz_attempts` | Student answers and scores *(Phase 9)* |
| `learning_progress` | Mastery level for each topic *(Phase 9)* |

Phase 3 ships the first three tables; the rest arrive with their phases.
Row Level Security is enabled on every table, so each student can only see
their own data. Lesson steps live in `lessons.lesson_state` (validated with Zod)
and are stored separately from chat messages, so a lesson can resume at an
exact step.

---

## Backend API

| Function | Purpose |
| --- | --- |
| `generate-lesson` | Creates a lesson plan |
| `send-message` | Handles student questions |
| `evaluate-answer` | Checks student answers |
| `generate-hint` | Gives a clue without the answer |
| `generate-whiteboard` | Produces visual instructions |
| `process-document` | Processes uploaded documents |
| `generate-quiz` | Creates practice questions |
| `save-progress` | Saves learning progress |

Phase 4 ships `generate-lesson` and `send-message`; Phase 5 adds
`generate-hint` and `evaluate-answer`. Every function checks the student's
token first, so only signed-in users can call the AI. Checkpoint feedback is
saved as ordinary chat messages, which gives the next tutor reply useful
context.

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

The app uses `can_advance` to show a **Continue** button. `verdict` is one of
`correct`, `partial` or `incorrect`; a partial answer can still advance when the
core idea is sound. The UI adds the feedback to the chat and keeps the student
on the step when it is not good enough.

---

## License

Released under the MIT License. See the `LICENSE` file for details.
