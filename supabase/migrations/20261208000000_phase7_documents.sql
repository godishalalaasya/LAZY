-- ============================================================================
-- Study.AI — Phase 7: documents, page chunks and full-text retrieval
--
-- Apply this migration once to a Supabase project (SQL Editor or `supabase db push`).
-- It is meant to run after the Phase 3 migration.
--
-- What this adds:
--   1. `documents`      one row per uploaded PDF or photo
--   2. `document_chunks` searchable text, split by page
--   3. a GIN index and a retrieval function for full-text search
--   4. a private Storage bucket with per-student policies
--   5. a `sources` column on messages, so tutor replies keep their page citations
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Documents
--    The original file lives in Storage. This row keeps the metadata the app
--    needs to list it. Ownership is direct, like `lessons`.
-- ----------------------------------------------------------------------------
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  filename text not null check (char_length(filename) between 1 and 200),
  file_path text not null check (char_length(file_path) between 1 and 500),
  mime_type text not null check (char_length(mime_type) between 1 and 100),
  size_bytes bigint not null check (size_bytes >= 0),
  page_count integer not null default 0 check (page_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.documents is
  'Uploaded study material. The file itself is stored in the private documents bucket.';

alter table public.documents enable row level security;

create policy "Users can view their own documents"
on public.documents
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own documents"
on public.documents
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own documents"
on public.documents
for delete
to authenticated
using ((select auth.uid()) = user_id);

create trigger documents_set_updated_at
before update on public.documents
for each row
execute function public.set_updated_at();

create index documents_user_created_idx
on public.documents (user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 2. Document chunks
--    Each page is split into overlapping chunks of under 1000 characters.
--    `content_fts` is generated automatically, so inserts never have to think
--    about search columns. Ownership is checked through the parent document.
-- ----------------------------------------------------------------------------
create table public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,
  page_number integer not null check (page_number >= 1),
  chunk_index integer not null default 0 check (chunk_index >= 0),
  content text not null check (char_length(content) between 1 and 4000),
  content_fts tsvector generated always as (to_tsvector('english', content)) stored,
  created_at timestamptz not null default now(),
  unique (document_id, page_number, chunk_index)
);

comment on table public.document_chunks is
  'Searchable text sections, one row per chunk of a page.';

alter table public.document_chunks enable row level security;

create policy "Users can view chunks in their own documents"
on public.document_chunks
for select
to authenticated
using (
  exists (
    select 1
    from public.documents
    where documents.id = document_chunks.document_id
      and documents.user_id = (select auth.uid())
  )
);

create policy "Users can add chunks to their own documents"
on public.document_chunks
for insert
to authenticated
with check (
  exists (
    select 1
    from public.documents
    where documents.id = document_chunks.document_id
      and documents.user_id = (select auth.uid())
  )
);

create policy "Users can delete chunks in their own documents"
on public.document_chunks
for delete
to authenticated
using (
  exists (
    select 1
    from public.documents
    where documents.id = document_chunks.document_id
      and documents.user_id = (select auth.uid())
  )
);

-- GIN is the right index for `@@` full-text matches.
create index document_chunks_fts_idx
on public.document_chunks
using gin (content_fts);

-- Fast "show the text for this document, in page order" queries.
create index document_chunks_document_page_idx
on public.document_chunks (document_id, page_number, chunk_index);

-- ----------------------------------------------------------------------------
-- 3. Full-text retrieval
--    `websearch_to_tsquery` accepts ordinary student questions safely, so no
--    query string is ever interpolated into SQL. Security invoker means the
--    caller's RLS policies still apply: a student cannot retrieve another
--    student's chunks by guessing a document id.
-- ----------------------------------------------------------------------------
create or replace function public.match_document_chunks(
  p_document_id uuid,
  p_query text,
  p_match_count integer default 6
)
returns table (
  id uuid,
  page_number integer,
  chunk_index integer,
  content text,
  rank real
)
language sql
stable
security invoker
set search_path = ''
as $$
  with search as (
    select websearch_to_tsquery(
      'english',
      coalesce(nullif(trim(p_query), ''), 'study')
    ) as query
  )
  select
    chunks.id,
    chunks.page_number,
    chunks.chunk_index,
    chunks.content,
    ts_rank(chunks.content_fts, search.query)::real as rank
  from public.document_chunks as chunks
  cross join search
  where chunks.document_id = p_document_id
    and chunks.content_fts @@ search.query
  order by rank desc, chunks.page_number asc, chunks.chunk_index asc
  limit least(greatest(p_match_count, 1), 20);
$$;

comment on function public.match_document_chunks(uuid, text, integer) is
  'Return the best full-text matches for one document, respecting RLS.';

-- ----------------------------------------------------------------------------
-- 4. Private Storage bucket
--    Files are saved as `<user-id>/<document-id>.<ext>`. The folder name is the
--    only ownership check the bucket needs; the anon key can never browse it.
--    The bucket repeats the app's size and type limits as a second line of
--    defence, in case a request skips the upload card.
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents',
  'documents',
  false,
  10485760, -- 10 MB
  array['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do nothing;

create policy "Students can read their own document files"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'documents'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy "Students can upload document files"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'documents'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy "Students can delete their own document files"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'documents'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

-- ----------------------------------------------------------------------------
-- 5. Page citations on chat messages
--    The tutor can now answer from a document. The frontend saves the small
--    list of page numbers and snippets next to the reply, so citations survive
--    a refresh. Existing messages simply default to an empty list.
-- ----------------------------------------------------------------------------
alter table public.messages
add column sources jsonb not null default '[]'::jsonb;

comment on column public.messages.sources is
  'Page references returned with a tutor reply, for example [{"pageNumber":3,"snippet":"..."}].';
