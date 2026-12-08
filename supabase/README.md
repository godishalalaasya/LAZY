# Supabase setup — Phases 3–7

This folder holds the database migrations and the Gemini-backed Edge Functions.

Phase 3 adds three tables, all protected by Row Level Security:

| Table | What it stores | Who can access it |
| --- | --- | --- |
| `profiles` | Display name and preferences for each account | The owner only |
| `lessons` | Lesson metadata, current step and `lesson_state` | The owner only |
| `messages` | Chat history for a lesson, including page citations | The owner of the lesson |

Phase 7 adds study material:

| Table / object | What it stores | Who can access it |
| --- | --- | --- |
| `documents` | Filename, storage path, type, size and page count | The owner only |
| `document_chunks` | Searchable text split by page, with a generated `tsvector` | The owner of the document |
| `documents` Storage bucket | The original PDF or photo, under `<user-id>/<document-id>` | The owner only |

The Phase 3 migration also creates a trigger on `auth.users` that inserts a
matching `profiles` row whenever someone signs up.

---

## 1. Create the tables

Run both migrations **in order**.

### Option A — SQL Editor (no CLI needed)

1. Open your project at [supabase.com](https://supabase.com).
2. Go to **SQL Editor → New query**.
3. Paste the contents of
   [`migrations/20261207000000_phase3_auth_and_lessons.sql`](./migrations/20261207000000_phase3_auth_and_lessons.sql).
4. Run it. You should see “Success. No rows returned”.
5. Repeat with
   [`migrations/20261208000000_phase7_documents.sql`](./migrations/20261208000000_phase7_documents.sql).

### Option B — Supabase CLI

```bash
npx supabase init          # once, creates supabase/config.toml
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

The Phase 7 migration creates the private `documents` bucket automatically. If
you prefer to create it by hand, use **Storage → New bucket**, name it
`documents`, and keep **Public bucket** switched off. The migration’s policies
expect files to live under `<user-id>/...`.

---

## 2. Check Auth settings

In the dashboard, open **Authentication → Providers → Email**:

- **Email provider** must be enabled.
- If **Confirm email** is on (recommended), new students get a confirmation
  link and cannot sign in until they click it. The app shows a “Check your
  inbox” screen when this happens.
- For quick local testing you may turn confirmation off, but keep it on for
  anything public.

Under **Authentication → URL Configuration**:

- **Site URL**: `http://localhost:5173` while developing.
- **Redirect URLs**: add `http://localhost:5173/login` so confirmation links
  return to the sign-in page.

---

## 3. Add the frontend keys

Create `frontend/.env` (never commit it):

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Restart `npm run dev` after changing `.env`.

> The anon key is safe in the browser **because RLS is enabled**. Never put the
> service-role key in the frontend — it bypasses RLS.

---

## 4. Deploy the AI functions

Phases 4 and 5 add four Edge Functions:

| Function | Purpose |
| --- | --- |
| `generate-lesson` | Turns the form (mode, subject, topic, difficulty) into a 3–6 step lesson plan |
| `send-message` | Loads the lesson and recent chat, then writes the tutor's next reply |
| `generate-hint` | Reads the current checkpoint and chat, then returns one progressive hint |
| `evaluate-answer` | Grades a checkpoint answer and returns feedback, a hint and a follow-up question |

All four run on Deno, verify the caller's Supabase token, and call Gemini only
from the server. The key is never sent to the browser. The hint and evaluator
functions share `_shared/lessonContext.ts`, which loads the lesson, its saved
step, the checkpoint and the last 12 messages under the student's RLS token.

Phase 7 adds no fifth function. PDF.js and Tesseract run in the browser, and
`send-message` uses the shared `_shared/documents.ts` helper to retrieve page
chunks when the request includes a `documentId`. That helper calls the
`match_document_chunks` SQL function with the student's token, so RLS decides
which chunks are visible. The response gains a `sources` array with page numbers
and snippets; the model is instructed to cite pages as `(p. 3)` inside the reply.

### Add the Gemini secret

Get a free key from [Google AI Studio](https://aistudio.google.com) → **API
keys**, then run this from the repository root:

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase secrets set GEMINI_API_KEY=your-gemini-key
```

The wrapper defaults to `gemini-2.5-flash`. To use another free-tier model:

```bash
npx supabase secrets set GEMINI_MODEL=gemini-2.5-flash
```

### Deploy

```bash
npx supabase functions deploy generate-lesson
npx supabase functions deploy send-message
npx supabase functions deploy generate-hint
npx supabase functions deploy evaluate-answer
```

If you already deployed in Phase 6, only `send-message` has changed. There is no
new function to deploy in Phase 7.

Keep JWT verification on (the default). The frontend sends the student's access
token with `supabase.functions.invoke`, and `_shared/auth.ts` checks it before
any Gemini call. This means a signed-out visitor cannot spend your quota.

### Test locally (optional)

Local serving needs [Docker](https://www.docker.com/) and the Supabase CLI.
If you have not used the CLI yet, run `npx supabase init` once.

```bash
cp supabase/functions/.env.example supabase/functions/.env
# edit supabase/functions/.env and paste your key
npx supabase start
npx supabase functions serve --env-file supabase/functions/.env
```

`supabase/functions/.env` is ignored by Git. Never commit it.

### What the functions return

`generate-lesson` returns the lesson contract from `AGENTS.md` and
`send-message` returns `{ "reply": "..." }`.

Phase 5 adds:

```http
POST /functions/v1/generate-hint
{ "lessonId": "uuid", "stepNumber": 2 }
→ { "hint": "Look at the inner differential…" }

POST /functions/v1/evaluate-answer
{ "lessonId": "uuid", "stepNumber": 2, "answer": "y first" }
→ {
  "verdict": "partial",
  "feedback": "You chose the right variable. Now say why.",
  "hint": "Which variable is the inner differential with respect to?",
  "follow_up_question": "What happens to x while y is integrated?",
  "can_advance": true
}
```

`verdict` is `correct`, `partial` or `incorrect`. `can_advance` is the app's
signal to show **Continue**; homework mode only advances when the method is
sound, and no mode reveals the final answer. Hints and feedback are written to
the `messages` table by the frontend, so the next tutor call sees them.

Phase 7 extends `send-message` with an optional `documentId`:

```http
POST /functions/v1/send-message
{
  "lessonId": "uuid",
  "message": "What does chapter 2 say about the inner integral?",
  "documentId": "uuid"
}

→ {
  "reply": "Your notes introduce the inner integral on p. 4...",
  "sources": [
    { "pageNumber": 4, "snippet": "Work from the inside out..." }
  ]
}
```

The page numbers come from `document_chunks.page_number`; `sources` is built on
the server from the retrieved rows. The frontend saves that array in
`messages.sources` and renders one chip per page. If the question has no
full-text match, the function falls back to the document's opening chunks so the
tutor still has context.

All helpers in `_shared/llm.ts` strip markdown fences, validate the JSON with
Zod, and retry once before showing a friendly error. The frontend validates the
response again in `frontend/src/lib/aiSchemas.ts`, so a malformed reply can
never reach the database or the whiteboard.

The prompt roles live in `_shared/prompts.ts`: Lesson Planner, Teaching Agent,
Hint Generator and Question Evaluator. They share one base prompt but receive
mode-specific rules for Topic, Homework and Exam Prep.

Phase 6 adds no Edge Function. The whiteboard renderers live in the frontend.
This folder only gained a more tolerant stored-state parser in
`_shared/schemas.ts`: an unknown whiteboard element type is replaced with a safe
placeholder, so hints and answer checks keep working for older or newer lessons.

That is still true in Phase 7. What changed on the server is `send-message`
(optional document retrieval) and `_shared/documents.ts` (the retrieval helper
plus citation snippets). The PDF and photo files never go to Gemini; only the
few matching text chunks are added to the prompt. The Edge Functions also validate
their output with Zod, so a malformed reply can never reach the database.

If Gemini returns 429 (free-tier rate limit), the app shows “The AI is busy
right now” and the student can try again. That is expected on a busy free tier.

### Errors you may see

| Message | Likely fix |
| --- | --- |
| “The AI is not configured yet” | Set the `GEMINI_API_KEY` secret, then redeploy or restart `functions serve` |
| “The AI key was rejected” | The key is wrong or was deleted; create a new one |
| “The AI rejected the request” | `GEMINI_MODEL` is not a valid model name |
| “The AI took too long” | Retry; the function gives up after 45 seconds |
| “Please sign in to use the AI tutor” | The session expired — sign in again |
| “This step has no checkpoint question” | Final steps have no checkpoint; check an earlier step |
| “Could not upload the file” | Check that the Phase 7 migration ran and the private `documents` bucket exists |
| “That document was not found in your account” | It was deleted, or it belongs to another student (RLS hides it) |
| “Could not search that document” | Run the Phase 7 migration; `match_document_chunks` is missing |

---

## How the security policies work

- `profiles`: select / insert / update only where `auth.uid() = id`.
- `lessons`: select / insert / update / delete only where
  `auth.uid() = user_id`.
- `messages`: access is granted through the parent lesson, using
  `exists (select 1 from lessons where ... user_id = auth.uid())`.
- Messages are append-only from the app (select + insert). Deleting a lesson
  cascades to its messages.
- `documents`: select / insert / delete only where `auth.uid() = user_id`.
- `document_chunks`: access is granted through the parent document.
- The `documents` Storage bucket is private. Its policies use
  `storage.foldername(name)[1] = auth.uid()::text`, so an object can only be
  uploaded, read or deleted by the student whose id is the first folder.

Deleting a document cascades to its chunks; the frontend also removes the
Storage object. If a request targets another student's row, RLS makes it look
like the row does not exist. That is why the app shows a friendly “lesson not
found” page instead of an error.

---

## Demo mode

If `frontend/.env` is missing or still contains the example values, the
frontend runs without accounts. Lessons are stored in `sessionStorage` and
disappear when the tab closes. This keeps the UI usable while you set Supabase
up, but it is **not** the real persistence layer.

Phase 5 hints and answer checks also fall back to small keyword heuristics in
`frontend/src/lib/demoTeaching.ts`. They only keep the checkpoint UI clickable
in demo mode; the real Gemini evaluator is used as soon as Supabase is
configured.

Phase 6 whiteboard rendering works in both modes. The hand-written
`double-integration` lesson includes LaTeX equations, a Recharts graph and two
SVG diagrams, so you can test the board without any backend setup. Open it from
the dashboard and try the **History** button in the whiteboard header.

Phase 7 documents also work in demo mode. PDF.js and Tesseract run in the
browser, and the extracted chunks are kept in `sessionStorage`. Demo mode does
not store the original file and caps the text at about 250,000 characters.
When Supabase is configured, the same code uploads the file to the private
bucket and writes rows to `documents` and `document_chunks`.
