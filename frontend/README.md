# Study.AI frontend

React + TypeScript + Vite client for Study.AI.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

The app currently runs on mock data. Supabase and Gemini are added in later phases.

## Routes

- `/` — marketing home and learning-mode cards
- `/dashboard` — mock progress dashboard and recent lessons
- `/lessons/new?mode=topic|homework|exam` — lesson creation form
- `/lessons/:lessonId` — immersive whiteboard + tutor chat workspace
- `/settings` — mock profile and preferences

Lessons, messages and the current step are kept in `sessionStorage` for the Phase 2
prototype, so they survive a refresh but reset when the tab closes.

## Build

```bash
npm run build
```
