-- YarnTime Supabase schema
-- Run this in the Supabase SQL editor after creating a project.
-- Then create a Storage bucket named `patterns` (public or authenticated).

create extension if not exists "pgcrypto";

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  craft_type text not null check (craft_type in ('crochet', 'knitting')),
  status text not null check (status in ('active', 'paused', 'finished')),
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  completed_at timestamptz,
  notes text not null default '',
  pattern_url text,
  pattern_pdf_path text,
  counters jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  duration_ms bigint not null,
  notes text not null default '',
  progress_before integer check (progress_before is null or (progress_before >= 0 and progress_before <= 100)),
  progress_after integer check (progress_after is null or (progress_after >= 0 and progress_after <= 100))
);

create index if not exists sessions_project_id_idx on public.sessions (project_id);
create index if not exists projects_user_id_idx on public.projects (user_id);

alter table public.projects enable row level security;
alter table public.sessions enable row level security;

create policy "Users manage own projects"
  on public.projects
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own sessions"
  on public.sessions
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Storage: create bucket `patterns` in the dashboard, then:
-- storage policies so auth.uid() can read/write objects under their user id prefix.
