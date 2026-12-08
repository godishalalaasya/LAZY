# Study.AI frontend

React + TypeScript + Vite client for Study.AI.

## Status

Phases 1–6 are complete: app shell, lesson workspace, Supabase accounts and
persistence, Gemini lesson planning/tutor/hints/answer checks, and the real
whiteboard (KaTeX equations, Recharts graphs, SVG diagrams and step history).

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell use `npm.cmd` if `npm.ps1` is blocked by the execution
policy.

Without valid Supabase values in `.env`, the app runs in demo mode: lessons live
in `sessionStorage`, and the tutor, hints and answer checks use the small demo
helpers instead of Gemini.

## Routes

- `/` — home and learning-mode cards
- `/dashboard` — progress dashboard and recent lessons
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

## Build

```bash
npm run build
```
