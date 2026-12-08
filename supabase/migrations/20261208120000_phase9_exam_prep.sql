-- ============================================================================
-- Study.AI — Phase 9: exam prep, quizzes and mastery tracking
--
-- Apply this migration once to a Supabase project (SQL Editor or `supabase db push`).
-- It is meant to run after the Phase 3 and Phase 7 migrations.
--
-- What this adds:
--   1. `quizzes`            a saved revision plan and its multiple-choice quiz
--   2. `quiz_attempts`      one row per completed quiz, with answers and score
--   3. `learning_progress`  one mastery row per student per topic
--
-- Every table is protected by Row Level Security. Quizzes can belong to a
-- lesson and/or a document, but both links are optional so a student can build
-- a quiz from a topic without creating a lesson first.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Quizzes
--    The AI output is normalised to camelCase before it is stored. Topics,
--    the revision plan and the questions are JSON arrays, validated by Zod in
--    the Edge Function and again in the frontend.
-- ----------------------------------------------------------------------------
create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id uuid references public.lessons (id) on delete set null,
  document_id uuid references public.documents (id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  subject text not null check (char_length(subject) between 1 and 100),
  topic text not null check (char_length(topic) between 1 and 200),
  difficulty text not null check (difficulty in ('beginner', 'intermediate', 'advanced')),
  source_filename text check (source_filename is null or char_length(source_filename) between 1 and 200),
  topics jsonb not null check (
    jsonb_typeof(topics) = 'array'
    and jsonb_array_length(topics) between 1 and 8
  ),
  revision_plan jsonb not null check (
    jsonb_typeof(revision_plan) = 'array'
    and jsonb_array_length(revision_plan) between 1 and 8
  ),
  questions jsonb not null check (
    jsonb_typeof(questions) = 'array'
    and jsonb_array_length(questions) between 1 and 12
  ),
  created_at timestamptz not null default now()
);

comment on table public.quizzes is
  'Saved exam-prep quizzes, including extracted topics and the revision plan.';

alter table public.quizzes enable row level security;

create policy "Users can view their own quizzes"
on public.quizzes
for select
to authenticated
using ((select auth.uid()) = user_id);

-- A quiz may be standalone, but if it points at a lesson or document, that row
-- must belong to the same student. RLS on the parent tables would hide someone
-- else's row anyway; this check makes the rule explicit at insert time.
create policy "Users can create their own quizzes"
on public.quizzes
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and (
    lesson_id is null
    or exists (
      select 1
      from public.lessons
      where lessons.id = quizzes.lesson_id
        and lessons.user_id = (select auth.uid())
    )
  )
  and (
    document_id is null
    or exists (
      select 1
      from public.documents
      where documents.id = quizzes.document_id
        and documents.user_id = (select auth.uid())
    )
  )
);

create policy "Users can delete their own quizzes"
on public.quizzes
for delete
to authenticated
using ((select auth.uid()) = user_id);

create index quizzes_user_created_idx
on public.quizzes (user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 2. Quiz attempts
--    The server grades the quiz again before inserting here, so the browser
--    cannot inflate a score. The full answer list is kept for future review
--    screens. Ownership is direct and also checked through the quiz.
-- ----------------------------------------------------------------------------
create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  answers jsonb not null default '[]'::jsonb check (jsonb_typeof(answers) = 'array'),
  score integer not null check (score >= 0),
  total integer not null check (total > 0 and score <= total),
  created_at timestamptz not null default now()
);

comment on table public.quiz_attempts is
  'Completed quiz attempts, with the graded answers and the final score.';

alter table public.quiz_attempts enable row level security;

create policy "Users can view their own quiz attempts"
on public.quiz_attempts
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own quiz attempts"
on public.quiz_attempts
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.quizzes
    where quizzes.id = quiz_attempts.quiz_id
      and quizzes.user_id = (select auth.uid())
  )
);

create index quiz_attempts_user_created_idx
on public.quiz_attempts (user_id, created_at desc);

create index quiz_attempts_quiz_idx
on public.quiz_attempts (quiz_id);

-- ----------------------------------------------------------------------------
-- 3. Learning progress
--    One row per student and topic. Mastery is a running average of quiz
--    performance on that topic, between 0 and 100. `attempts` counts quizzes
--    that included the topic, and `correct` counts correct questions.
-- ----------------------------------------------------------------------------
create table public.learning_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  topic text not null check (char_length(topic) between 1 and 120),
  subject text not null check (char_length(subject) between 1 and 100),
  mastery_level integer not null default 0 check (mastery_level between 0 and 100),
  attempts integer not null default 0 check (attempts >= 0),
  correct integer not null default 0 check (correct >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, topic)
);

comment on table public.learning_progress is
  'Mastery per topic, updated after each quiz attempt.';

alter table public.learning_progress enable row level security;

create policy "Users can view their own learning progress"
on public.learning_progress
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own learning progress"
on public.learning_progress
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own learning progress"
on public.learning_progress
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own learning progress"
on public.learning_progress
for delete
to authenticated
using ((select auth.uid()) = user_id);

create trigger learning_progress_set_updated_at
before update on public.learning_progress
for each row
execute function public.set_updated_at();

create index learning_progress_user_mastery_idx
on public.learning_progress (user_id, mastery_level);
