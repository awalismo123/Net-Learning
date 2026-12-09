-- ============================================================
-- Net-Learning — initial schema (Phase 1)
-- Tables: modules, labs, user_progress (+ glossary_terms)
-- ============================================================

-- ---------- Curriculum modules ----------
create table if not exists public.modules (
  id               uuid primary key default gen_random_uuid(),
  title            text not null,
  what_is_it       text not null,
  why_we_need_it   text not null,
  how_it_works     text not null,
  difficulty_level text not null default 'beginner'
    check (difficulty_level in ('beginner', 'intermediate', 'advanced')),
  order_index      integer not null default 0,
  created_at       timestamptz not null default now()
);

create index if not exists modules_order_idx
  on public.modules (order_index);

-- ---------- Interactive labs ----------
create table if not exists public.labs (
  id                    uuid primary key default gen_random_uuid(),
  module_id             uuid not null
    references public.modules (id) on delete cascade,
  title                 text not null,
  initial_topology_json jsonb not null default '{}'::jsonb,
  success_criteria      text not null,
  created_at            timestamptz not null default now()
);

create index if not exists labs_module_idx
  on public.labs (module_id);

-- ---------- Per-user lesson progress ----------
create table if not exists public.user_progress (
  user_id      uuid not null references auth.users (id) on delete cascade,
  module_id    uuid not null
    references public.modules (id) on delete cascade,
  is_completed boolean not null default false,
  last_visited timestamptz not null default now(),
  primary key (user_id, module_id)
);

create index if not exists user_progress_user_idx
  on public.user_progress (user_id);

-- ---------- Glossary (plain-English term definitions) ----------
create table if not exists public.glossary_terms (
  id          uuid primary key default gen_random_uuid(),
  term        text not null unique,
  definition  text not null,
  example     text,
  order_index integer not null default 0
);

create index if not exists glossary_order_idx
  on public.glossary_terms (order_index);

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.modules enable row level security;
alter table public.labs enable row level security;
alter table public.user_progress enable row level security;
alter table public.glossary_terms enable row level security;

-- Curriculum content is public (read-only for everyone)
drop policy if exists "Modules are readable by everyone" on public.modules;
create policy "Modules are readable by everyone"
  on public.modules for select
  using (true);

drop policy if exists "Labs are readable by everyone" on public.labs;
create policy "Labs are readable by everyone"
  on public.labs for select
  using (true);

drop policy if exists "Glossary is readable by everyone" on public.glossary_terms;
create policy "Glossary is readable by everyone"
  on public.glossary_terms for select
  using (true);

-- Progress is private to its owner
drop policy if exists "Users can view their own progress" on public.user_progress;
create policy "Users can view their own progress"
  on public.user_progress for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own progress" on public.user_progress;
create policy "Users can insert their own progress"
  on public.user_progress for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own progress" on public.user_progress;
create policy "Users can update their own progress"
  on public.user_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own progress" on public.user_progress;
create policy "Users can delete their own progress"
  on public.user_progress for delete
  using (auth.uid() = user_id);

-- ============================================================
-- Grants (explicit, in case default privileges differ)
-- ============================================================
grant select on public.modules to anon, authenticated;
grant select on public.labs to anon, authenticated;
grant select on public.glossary_terms to anon, authenticated;
grant select, insert, update, delete on public.user_progress to authenticated;
