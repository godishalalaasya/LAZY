# Security review (Phase 12)

This document records what was checked before the first public release, what
is enforced by the backend, and which risks are accepted for this student
project.

## Summary

| Area | Result |
| --- | --- |
| Row Level Security (RLS) | Enabled on every application table |
| Storage | Private bucket with owner-folder policies |
| Edge Functions | Every function verifies the caller's Supabase token first |
| Secrets | Only the Supabase URL and anon key reach the browser; Gemini key is a Supabase secret |
| Input validation | Every request body and every AI response is validated with Zod |
| SQL injection | Queries use the Supabase client or parameterised SQL functions |
| Frontend rendering | React escapes text; AI never returns HTML, SVG or code |
| Error handling | App-level error boundary plus per-page loading/error states |
| Automated checks | Vitest unit tests, oxlint, TypeScript build, GitHub Actions CI |

## Database and Storage

All tables in `supabase/migrations/` enable RLS and only grant access to
`authenticated` users:

- `profiles` — read, insert and update only your own row (`auth.uid() = id`).
- `lessons` — full CRUD only for rows where `user_id = auth.uid()`.
- `messages` — visible/insertable only when the parent lesson belongs to you.
- `documents` — read, insert and delete only your own rows; Storage uploads are
  restricted to the `<your-user-id>/...` folder.
- `document_chunks` — access checked through the parent document's owner.
- `quizzes` — read, insert and delete only your own quizzes; optional
  `lesson_id` and `document_id` links must also point at rows you own.
- `quiz_attempts` — visible to the owner; inserts require the linked quiz to be
  yours and `score <= total`.
- `learning_progress` — owner-only CRUD, with a `unique (user_id, topic)`
  constraint and range checks (`mastery_level` 0–100).

The `documents` Storage bucket is private, limited to 10 MB, and only accepts
PDF, PNG, JPEG and WebP MIME types. Files are stored at
`<user-id>/<document-id>.<ext>`, and all three Storage policies check the first
folder segment against `auth.uid()`.

`public.match_document_chunks` is a `security invoker` SQL function with
`set search_path = ''`. It uses `websearch_to_tsquery`, so student questions are
never concatenated into SQL, and the caller's RLS policies still filter chunks —
guessing another student's document id returns no rows. The match count is
clamped between 1 and 20.

Profile creation uses a `security definer` trigger (`handle_new_user`) with
`set search_path = ''`. It only inserts the new auth user's own profile row from
`auth.users` metadata.

## Edge Functions

- Every function builds a Supabase client from the caller's `Authorization:
  Bearer <access_token>` header, calls `auth.getUser(token)` to verify it, and
  runs all database reads/writes as that user. RLS therefore applies inside the
  functions exactly as it does in the browser.
- Anonymous callers are rejected with `401` before any Gemini quota is spent.
- Request bodies are parsed with `safeParse` against strict Zod schemas
  (`generateLessonRequestSchema`, `sendMessageRequestSchema`, etc.) with length,
  UUID and enum limits. Invalid input returns `400` with a friendly message.
- Gemini responses are stripped of markdown fences, parsed as JSON, validated
  with Zod, and retried once when malformed. Only validated values are returned
  to the client or saved.
- `generate-quiz` stores the quiz server-side and returns only what the UI needs.
  `save-progress` re-grades answers against the stored correct indexes; client
  answers are limited to option indexes `0–3` and valid question ids.
- Errors are returned as `{ "error": "friendly message" }`. Internal details
  (provider errors, stack traces, database messages) are logged server-side with
  `console.error` and not sent to the browser.

## Secrets

- The frontend reads only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
  The anon key is designed to be public; RLS is what protects the data.
- `GEMINI_API_KEY` (and optional `GEMINI_MODEL`) are read from `Deno.env` in
  `_shared/llm.ts` and must be set with `supabase secrets set`. They are never
  referenced by frontend code and are not present in the repository.
- The Supabase service-role key is never used anywhere in this project.
- `.env` files are ignored by Git; only `.env.example` placeholders are tracked.
- GitHub Actions uses the automatically provided `GITHUB_TOKEN`; no cloud
  credentials are stored in the repository.

## Accepted risks and limitations

These are known trade-offs for a single-student app and are not data leaks:

1. **CORS allows any origin.** Edge Function responses send
   `Access-Control-Allow-Origin: *`. Authentication uses explicit `Authorization`
   headers (not cookies), so another website cannot make authenticated requests
   on a student's behalf. Tighten `_shared/http.ts` to an allow-list if the app
   is ever offered as a multi-tenant service.
2. **Quiz answers are visible to the quiz owner.** The browser grades locally
   for instant results, so `correctIndex` is present in the quiz returned to the
   owner's browser. This only affects the student's own practice data. The API
   still re-grades server-side before saving mastery so a tampered request does
   not produce a stored score, and RLS means no other user's data is reachable.
3. **Direct REST writes by the owner.** A signed-in owner could use the Supabase
   REST API with their own token to insert rows into their own tables (for
   example a `learning_progress` row). This only affects their own data and is
   inherent in a backend-less client architecture with anon-key access.
4. **Demo mode stores data on the device.** Without Supabase credentials, lessons,
   documents, quizzes and mastery live in browser `sessionStorage` and disappear
   when the tab closes. This is intentional for previews and contains no real
   accounts.
5. **The debug APK is for testing.** `app-debug.apk` is signed with the Android
   debug keystore and is not suitable for Play Store submission or as a
   long-term distribution key. Create a private release keystore before
   publishing a production build.
6. **AI output is untrusted.** Gemini responses are validated with Zod and
   rendered only through React components. KaTeX renders formulas in safe mode,
   diagrams are chosen from built-in SVG components, and markdown-like text is
   rendered as plain text, so prompt-injected model output cannot inject scripts.

## Operational checklist

Before exposing a real Supabase project publicly:

- [ ] Apply all three migrations and confirm RLS is enabled on every table.
- [ ] Keep "Confirm email" on in Supabase Auth settings, and configure the
      allowed redirect URLs (local, GitHub Pages and Capacitor origins).
- [ ] Set `GEMINI_API_KEY` with `supabase secrets set` and never commit it.
- [ ] Deploy all six Edge Functions with JWT verification enabled.
- [ ] If using the GitHub Pages workflow with real accounts, add repository
      variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under
      **Settings → Secrets and variables → Actions → Variables**.
- [ ] Rotate the Gemini key immediately if it is ever pasted into a chat, issue
      or commit.
