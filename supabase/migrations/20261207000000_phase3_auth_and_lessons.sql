-- ============================================================================
-- Study.AI — Phase 3: accounts, profiles, lessons and messages
--
-- Apply this migration once to a Supabase project (SQL Editor or `supabase db push`).
-- It is safe to re-run only on an empty project; migrations are meant to run once.
--
-- Tables added in later phases (documents, quizzes, ...) get their own migrations.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Shared helper: keep `updated_at` accurate on every update.
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. Profiles
--    One row per auth user. Created automatically by a trigger on auth.users,
--    so the frontend never has to insert it by hand.
-- ----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text check (char_length(username) between 2 and 30),
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Public profile data for each signed-in student.';

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
on public.profiles
for select
to authenticated
using ((select auth.uid()) = id);

create policy "Users can insert their own profile"
on public.profiles
for insert
to authenticated
with check ((select auth.uid()) = id);

create policy "Users can update their own profile"
on public.profiles
for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create trigger profiles_set_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();

-- Runs after Supabase creates the auth user. `security definer` lets the
-- function write to public.profiles even though the new user has no session yet.
-- The username is sanitised so an unusual email (e.g. one letter before @)
-- can never break signup by violating the profile check constraint.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate text := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Student'
  );
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    case
      when char_length(candidate) >= 2 then left(candidate, 30)
      else 'Student'
    end
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. Lessons
--    `lesson_state` holds the structured lesson (steps, whiteboard elements)
--    and is deliberately separate from `messages`, so a lesson can resume at
--    a specific step even after the chat grows.
-- ----------------------------------------------------------------------------
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  subject text not null check (char_length(subject) between 1 and 100),
  topic text not null check (char_length(topic) between 1 and 200),
  mode text not null check (mode in ('topic', 'homework', 'exam')),
  difficulty text not null
    check (difficulty in ('beginner', 'intermediate', 'advanced')),
  current_step integer not null default 1 check (current_step >= 1),
  lesson_state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.lessons is 'Saved lessons, one row per lesson owned by a student.';

alter table public.lessons enable row level security;

create policy "Users can view their own lessons"
on public.lessons
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own lessons"
on public.lessons
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own lessons"
on public.lessons
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own lessons"
on public.lessons
for delete
to authenticated
using ((select auth.uid()) = user_id);

create trigger lessons_set_updated_at
before update on public.lessons
for each row
execute function public.set_updated_at();

-- Fast "my lessons, newest first" queries.
create index lessons_user_updated_idx
on public.lessons (user_id, updated_at desc);

-- ----------------------------------------------------------------------------
-- 4. Messages
--    A message belongs to a lesson; ownership is checked through that lesson.
--    Messages are append-only from the app, so only select + insert are allowed.
-- ----------------------------------------------------------------------------
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  role text not null check (role in ('student', 'tutor')),
  content text not null check (char_length(content) between 1 and 20000),
  created_at timestamptz not null default now()
);

comment on table public.messages is 'Chat history for each lesson.';

alter table public.messages enable row level security;

create policy "Users can view messages in their own lessons"
on public.messages
for select
to authenticated
using (
  exists (
    select 1
    from public.lessons
    where lessons.id = messages.lesson_id
      and lessons.user_id = (select auth.uid())
  )
);

create policy "Users can add messages to their own lessons"
on public.messages
for insert
to authenticated
with check (
  exists (
    select 1
    from public.lessons
    where lessons.id = messages.lesson_id
      and lessons.user_id = (select auth.uid())
  )
);

create index messages_lesson_created_idx
on public.messages (lesson_id, created_at);
