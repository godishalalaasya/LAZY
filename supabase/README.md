# Supabase setup — Phase 3

This folder holds the database migrations and (from Phase 4) Edge Functions.

Phase 3 adds three tables, all protected by Row Level Security:

| Table | What it stores | Who can access it |
| --- | --- | --- |
| `profiles` | Display name and preferences for each account | The owner only |
| `lessons` | Lesson metadata, current step and `lesson_state` | The owner only |
| `messages` | Chat history for a lesson | The owner of the lesson |

The migration also creates a trigger on `auth.users` that inserts a matching
`profiles` row whenever someone signs up.

---

## 1. Create the tables

### Option A — SQL Editor (no CLI needed)

1. Open your project at [supabase.com](https://supabase.com).
2. Go to **SQL Editor → New query**.
3. Paste the contents of
   [`migrations/20261207000000_phase3_auth_and_lessons.sql`](./migrations/20261207000000_phase3_auth_and_lessons.sql).
4. Run it. You should see “Success. No rows returned”.

### Option B — Supabase CLI

```bash
npx supabase init          # once, creates supabase/config.toml
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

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

## How the security policies work

- `profiles`: select / insert / update only where `auth.uid() = id`.
- `lessons`: select / insert / update / delete only where
  `auth.uid() = user_id`.
- `messages`: access is granted through the parent lesson, using
  `exists (select 1 from lessons where ... user_id = auth.uid())`.
- Messages are append-only from the app (select + insert). Deleting a lesson
  cascades to its messages.

If a request targets another student's row, RLS makes it look like the row
does not exist. That is why the app shows a friendly “lesson not found” page
instead of an error.

---

## Demo mode

If `frontend/.env` is missing or still contains the example values, the
frontend runs without accounts. Lessons are stored in `sessionStorage` and
disappear when the tab closes. This keeps the UI usable while you set Supabase
up, but it is **not** the real persistence layer.
