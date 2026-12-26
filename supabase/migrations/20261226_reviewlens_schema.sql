-- ReviewLens Master Schema Migration
-- Non-destructive transition from Trace schema to ReviewLens canonical schema.
-- Follows Supabase Postgres best practices: UUID PKs, strict RLS with (select auth.uid()),
-- indexed foreign keys, deduplication fingerprints, and private Storage policies.

create extension if not exists "pgcrypto";

-- 1. Ensure profiles table exists (reused from Trace)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Projects (each represents one business or product research exercise)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  business_name text not null,
  website text,
  description text,
  industry text,
  geography text,
  research_objective text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_owner_id on public.projects(owner_id);
create index if not exists idx_projects_archived_at on public.projects(archived_at) where archived_at is null;

-- 3. Project Members (team access control)
create table if not exists public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create index if not exists idx_project_members_user_id on public.project_members(user_id);

-- Security-definer helper for RLS (pinned search_path, avoids recursive policy evaluation)
create or replace function public.is_project_member(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.projects p
    where p.id = p_project_id
      and p.owner_id = (select auth.uid())
  )
  or exists (
    select 1
    from public.project_members pm
    where pm.project_id = p_project_id
      and pm.user_id = (select auth.uid())
  );
$$;

-- Automatically register project owner in project_members on insert
create or replace function public.handle_new_project_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.project_members (project_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (project_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_new_project_owner on public.projects;
create trigger trg_new_project_owner
  after insert on public.projects
  for each row execute function public.handle_new_project_owner();

-- 4. Sources (review URLs, file imports, authorized connectors)
create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  platform text not null,
  business_name text,
  url text,
  location text,
  collection_method text not null default 'manual_import' check (
    collection_method in ('official_api', 'public_feed', 'manual_import', 'authorized_connector', 'unsupported')
  ),
  access_requirements jsonb not null default '[]'::jsonb,
  capabilities jsonb not null default '{}'::jsonb,
  status text not null default 'pending_approval' check (
    status in (
      'discovered',
      'pending_approval',
      'supported',
      'authorization_required',
      'unsupported',
      'collecting',
      'completed',
      'partial',
      'failed'
    )
  ),
  metadata jsonb not null default '{}'::jsonb,
  last_collected_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_sources_project_id on public.sources(project_id);
create index if not exists idx_sources_platform on public.sources(project_id, platform);
create index if not exists idx_sources_status on public.sources(project_id, status);

-- 5. Discovery Results (candidate sources pending user approval)
create table if not exists public.discovery_results (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  platform text not null,
  title text not null,
  url text not null,
  business_name text,
  location text,
  collection_method text not null default 'unsupported',
  access_requirements jsonb not null default '[]'::jsonb,
  status text not null default 'discovered' check (status in ('discovered', 'approved', 'rejected')),
  rationale text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_discovery_results_project_id on public.discovery_results(project_id);
create unique index if not exists idx_discovery_results_unique_url on public.discovery_results(project_id, url);

-- 6. Collection Jobs (background collection tracking, retry, resume)
create table if not exists public.collection_jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  source_id uuid not null references public.sources(id) on delete cascade,
  status text not null default 'pending' check (
    status in ('pending', 'collecting', 'completed', 'partial', 'failed', 'cancelled')
  ),
  started_at timestamptz,
  completed_at timestamptz,
  records_retrieved integer not null default 0,
  records_skipped integer not null default 0,
  duplicate_records integer not null default 0,
  failed_records integer not null default 0,
  pagination_cursor text,
  pages_fetched integer not null default 0,
  coverage_limitations text,
  error_details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_collection_jobs_project_id on public.collection_jobs(project_id, created_at desc);
create index if not exists idx_collection_jobs_source_id on public.collection_jobs(source_id);

-- 7. Imports (file import history + preserved original file metadata)
-- Preserve legacy Trace imports table if it exists with incompatible text PK
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'imports' and column_name = 'workspace_id'
  ) then
    alter table public.imports rename to legacy_trace_imports;
  end if;
end $$;

create table if not exists public.imports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  source_id uuid references public.sources(id) on delete set null,
  file_name text not null,
  file_type text not null check (file_type in ('csv', 'xlsx', 'json', 'paste')),
  file_size bigint,
  storage_path text,
  status text not null default 'pending' check (
    status in ('pending', 'validating', 'completed', 'completed_with_warnings', 'failed')
  ),
  column_mapping jsonb not null default '{}'::jsonb,
  total_rows integer not null default 0,
  accepted_rows integer not null default 0,
  duplicate_rows integer not null default 0,
  error_rows integer not null default 0,
  error_summary jsonb not null default '[]'::jsonb,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_imports_project_id on public.imports(project_id, created_at desc);

-- 8. Reviews (canonical normalized customer review records)
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  source_id uuid not null references public.sources(id) on delete cascade,
  import_id uuid references public.imports(id) on delete set null,
  collection_job_id uuid references public.collection_jobs(id) on delete set null,
  external_id text,
  platform text not null,
  business_name text,
  location text,
  rating numeric(3, 2) check (rating is null or (rating >= 0 and rating <= 5)),
  review_title text,
  review_text text not null,
  analysis_text text,
  author_name text,
  language text default 'en',
  review_date timestamptz,
  collected_at timestamptz not null default now(),
  original_url text,
  is_duplicate boolean not null default false,
  fingerprint text not null,
  metadata jsonb not null default '{}'::jsonb,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_reviews_project_id on public.reviews(project_id);
create index if not exists idx_reviews_source_id on public.reviews(source_id);
create index if not exists idx_reviews_platform on public.reviews(project_id, platform);
create index if not exists idx_reviews_rating on public.reviews(project_id, rating);
create index if not exists idx_reviews_date on public.reviews(project_id, review_date desc nulls last);
create index if not exists idx_reviews_language on public.reviews(project_id, language);
create index if not exists idx_reviews_fingerprint on public.reviews(project_id, fingerprint);
create index if not exists idx_reviews_duplicate on public.reviews(project_id, is_duplicate);
create unique index if not exists idx_reviews_unique_external
  on public.reviews(project_id, source_id, external_id)
  where external_id is not null;

-- Full-text search index on title + review text
create index if not exists idx_reviews_fts
  on public.reviews using gin (to_tsvector('english', coalesce(review_title, '') || ' ' || coalesce(review_text, '')));

-- 9. Review Analyses (optional AI outputs kept strictly separate from original reviews)
create table if not exists public.review_analyses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  review_id uuid references public.reviews(id) on delete cascade,
  analysis_type text not null check (
    analysis_type in (
      'sentiment',
      'topic_extraction',
      'positive_experience',
      'negative_experience',
      'complaint',
      'expectation',
      'theme_summary'
    )
  ),
  sentiment text check (sentiment is null or sentiment in ('positive', 'neutral', 'negative', 'mixed')),
  sentiment_score numeric(4, 3),
  topics text[] not null default '{}',
  label text,
  summary text,
  supporting_review_ids uuid[] not null default '{}',
  confidence numeric(4, 3),
  provider text not null default 'none',
  model text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_review_analyses_project_id on public.review_analyses(project_id);
create index if not exists idx_review_analyses_review_id on public.review_analyses(review_id);
create index if not exists idx_review_analyses_type on public.review_analyses(project_id, analysis_type);

-- 10. Exports (download history + private signed Storage downloads)
create table if not exists public.exports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  format text not null check (format in ('csv', 'xlsx', 'json', 'markdown', 'pdf')),
  scope text not null default 'all_reviews' check (
    scope in ('all_reviews', 'filtered_reviews', 'selected_reviews', 'ai_enriched', 'source_summary', 'collection_report')
  ),
  record_count integer not null default 0,
  file_name text not null,
  storage_path text,
  filters jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_exports_project_id on public.exports(project_id, created_at desc);

-- =========================================================================
-- STRICT ROW LEVEL SECURITY (RLS)
-- Every user can ONLY access projects they own or are members of.
-- =========================================================================

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.sources enable row level security;
alter table public.discovery_results enable row level security;
alter table public.collection_jobs enable row level security;
alter table public.imports enable row level security;
alter table public.reviews enable row level security;
alter table public.review_analyses enable row level security;
alter table public.exports enable row level security;

-- Profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
drop policy if exists "profiles_upsert_own" on public.profiles;
create policy "profiles_upsert_own" on public.profiles
  for all to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Projects
drop policy if exists "projects_select_member" on public.projects;
create policy "projects_select_member" on public.projects
  for select to authenticated using (public.is_project_member(id));
drop policy if exists "projects_insert_owner" on public.projects;
create policy "projects_insert_owner" on public.projects
  for insert to authenticated with check (owner_id = (select auth.uid()));
drop policy if exists "projects_update_owner" on public.projects;
create policy "projects_update_owner" on public.projects
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
drop policy if exists "projects_delete_owner" on public.projects;
create policy "projects_delete_owner" on public.projects
  for delete to authenticated using (owner_id = (select auth.uid()));

-- Project Members
drop policy if exists "project_members_select" on public.project_members;
create policy "project_members_select" on public.project_members
  for select to authenticated using (public.is_project_member(project_id));
drop policy if exists "project_members_manage_owner" on public.project_members;
create policy "project_members_manage_owner" on public.project_members
  for all to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())));

-- Sources, Discovery, Collection Jobs, Imports, Reviews, Analyses, Exports
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'sources',
    'discovery_results',
    'collection_jobs',
    'imports',
    'reviews',
    'review_analyses',
    'exports'
  ] loop
    execute format('drop policy if exists %I on public.%I;', tbl || '_all_member', tbl);
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.is_project_member(project_id)) with check (public.is_project_member(project_id));',
      tbl || '_all_member',
      tbl
    );
  end loop;
end $$;

-- Private Storage Buckets for original imports & generated exports
insert into storage.buckets (id, name, public)
values ('imports', 'imports', false), ('exports', 'exports', false)
on conflict (id) do nothing;

drop policy if exists "imports_bucket_member" on storage.objects;
create policy "imports_bucket_member" on storage.objects
  for all to authenticated
  using (
    bucket_id = 'imports'
    and public.is_project_member((storage.foldername(name))[1]::uuid)
  )
  with check (
    bucket_id = 'imports'
    and public.is_project_member((storage.foldername(name))[1]::uuid)
  );

drop policy if exists "exports_bucket_member" on storage.objects;
create policy "exports_bucket_member" on storage.objects
  for all to authenticated
  using (
    bucket_id = 'exports'
    and public.is_project_member((storage.foldername(name))[1]::uuid)
  )
  with check (
    bucket_id = 'exports'
    and public.is_project_member((storage.foldername(name))[1]::uuid)
  );
