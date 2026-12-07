# Study.AI — AI Tutor with Whiteboard, Voice and Document Understanding

An Ahaboard-inspired AI tutor that **teaches** instead of just answering. Students learn through step-by-step lessons, a visual whiteboard, voice conversation, and their own uploaded notes or textbooks.

> Solo project · Web + Android (PWA → Capacitor) · Zero-budget, free-tier architecture

---

## Features

| Module | What it does |
| --- | --- |
| **AI Tutor** | Plans lessons, explains one step at a time, checks answers, gives hints without revealing solutions |
| **Whiteboard** | Renders text, LaTeX equations (KaTeX), graphs (Recharts) and SVG diagrams from structured AI output |
| **Learning Material** | Upload PDFs or photos of textbook pages; text is extracted (PDF.js / Tesseract.js), chunked and retrieved to answer questions with page references |
| **Voice Tutor** | Push-to-talk using browser Speech Recognition and Speech Synthesis, with a typing fallback |
| **Exam Prep** | Extracts topics from study material, teaches them, generates quizzes and tracks mastery |

### Learning modes

All three modes use the same teaching engine with different instructions:

- **Topic mode** — learn from fundamentals, progress gradually
- **Homework mode** — student attempts first, tutor gives hints
- **Exam prep mode** — follows uploaded syllabus, generates revision and tests

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React + TypeScript + Vite + Tailwind CSS |
| Routing / validation | React Router, Zod |
| Backend | Supabase Edge Functions (TypeScript / Deno) |
| Database, Auth, Storage | Supabase (PostgreSQL + Row Level Security) |
| AI | Google Gemini API (free tier, via Google AI Studio) |
| PDF / OCR | PDF.js (`pdfjs-dist`), Tesseract.js |
| Math / graphs | KaTeX, Recharts |
| Whiteboard | SVG + React |
| Voice | Web Speech API (recognition + synthesis) |
| Mobile | PWA first, then Capacitor for Android |
| Hosting | Vercel Hobby (personal use) |

---

## Architecture

```
React PWA (Vite)
   │
   ├── Supabase Auth ─────────── accounts
   ├── Supabase Postgres (RLS) ─ lessons, messages, documents, chunks, quizzes, progress
   ├── Supabase Storage ──────── uploaded materials
   └── Supabase Edge Functions ─ hold the Gemini API key, run AI prompts
              │
              └── Gemini API
```

Key design decisions:

- **The AI returns structured JSON, never executable code.** The frontend validates it with Zod and renders known element types only.
- **One model, several structured prompts** (planner, teacher, evaluator, hint generator) instead of multiple agents.
- **Lesson state is stored separately from chat messages**, so a lesson can resume from a given step.
- **No vector database in v1.** Retrieval uses PostgreSQL full-text search over document chunks.
- **API keys never reach the browser.** Gemini calls happen only inside Edge Functions.

---

## Project structure

```
ai-tutor/
├── frontend/
│   └── src/
│       ├── components/   Sidebar, Navbar, ChatWindow, ChatMessage, Whiteboard,
│       │                 VoiceControls, FileUploader, DocumentViewer
│       ├── pages/        Home, Dashboard, Lesson, Settings
│       ├── services/     supabase.ts, lessonService.ts, documentService.ts,
│       │                 speechRecognition.ts, speechSynthesis.ts
│       ├── utils/        pdfExtractor.ts, imageOCR.ts, textChunker.ts
│       ├── types/        lesson.ts
│       └── App.tsx
├── supabase/
│   ├── migrations/       SQL schema + RLS policies
│   └── functions/        generate-lesson, send-message, evaluate-answer,
│                         generate-hint, generate-whiteboard, process-document,
│                         generate-quiz, save-progress
├── README.md
└── OPENCODE_PROMPT.md
```

---

## Database schema

| Table | Key fields |
| --- | --- |
| `profiles` | id, username, preferences |
| `lessons` | id, user_id, title, mode, created_at |
| `messages` | id, lesson_id, role, content |
| `documents` | id, user_id, file_path, filename |
| `document_chunks` | id, document_id, page_number, content |
| `whiteboard_elements` | id, lesson_id, step_number, element_data |
| `quizzes` | id, lesson_id, questions |
| `quiz_attempts` | id, quiz_id, answers, score |
| `learning_progress` | id, user_id, topic, mastery_level |

Row Level Security is enabled on every table: a student can only access their own data.

---

## Getting started

### Prerequisites

- Node.js LTS, npm, Git
- A free [Supabase](https://supabase.com) account
- A free Gemini API key from [Google AI Studio](https://aistudio.google.com)
- Supabase CLI (`npm install -g supabase` or use `npx supabase`)

### 1. Clone and install

```bash
git clone https://github.com/<your-username>/ai-tutor.git
cd ai-tutor/frontend
npm install
```

### 2. Configure environment variables

Create `frontend/.env`:

```
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Set the Gemini key as a **Supabase secret** (never in frontend code):

```bash
npx supabase secrets set GEMINI_API_KEY=your-gemini-key
```

### 3. Set up the database

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

### 4. Deploy Edge Functions

```bash
npx supabase functions deploy generate-lesson
# repeat for the other functions, or deploy all with:
npx supabase functions deploy
```

### 5. Run the app

```bash
cd frontend
npm run dev
```

---

## Android build (later)

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init
npm run build
npx cap add android
npx cap sync
npx cap open android
```

Requires Android Studio and an Android SDK. Test the PWA thoroughly before this step.

---

## Roadmap

- [ ] Week 1 — Project setup, dashboard shell
- [ ] Week 2 — Lesson screen, clickable prototype with mock data
- [ ] Week 3 — Supabase auth, database, saved lessons
- [ ] Week 4 — Gemini integration via Edge Function
- [ ] Week 5 — Teaching engine (steps, hints, evaluation)
- [ ] Week 6 — Interactive whiteboard
- [ ] Week 7 — PDF and image processing, OCR, retrieval
- [ ] Week 8 — Voice interaction
- [ ] Week 9 — Exam preparation and quizzes
- [ ] Week 10 — PWA and mobile optimisation
- [ ] Week 11 — Android app with Capacitor
- [ ] Week 12 — Testing, security, documentation

---

## Free-tier limitations

- **Gemini free tier:** model availability and rate limits change, and free-tier data may be used to improve Google products. **Do not upload private or sensitive documents.**
- **Supabase Free:** about 500 MB database and 1 GB file storage; inactive projects may be paused.
- **Vercel Hobby:** for personal, non-commercial use.
- **Browser speech APIs:** support varies across browsers and Android devices and may use a remote service. A text input is always available.
- **OCR:** may misread equations, so students can edit extracted text before using it.

Check each provider's current terms before relying on these limits.

---

## Security checklist

- [x] Gemini key and Supabase service-role key stay server-side only
- [x] Row Level Security on all tables
- [x] File type and size validation on uploads
- [x] AI output validated with Zod before rendering
- [x] `.env` files listed in `.gitignore`

---

## Screenshots

_Add screenshots of the dashboard, lesson screen, whiteboard and mobile view here._

---

## License

MIT — see `LICENSE`.
