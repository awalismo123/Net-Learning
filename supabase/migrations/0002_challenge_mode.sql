-- ============================================================
-- Phase 3B — Break & Fix challenge mode
-- Adds challenge metadata to labs.
-- ============================================================

alter table public.labs
  add column if not exists lab_type text not null default 'guided';

alter table public.labs
  add column if not exists mission text;

alter table public.labs
  add column if not exists target_source_id text;

alter table public.labs
  add column if not exists target_destination_id text;

alter table public.labs
  add column if not exists hints jsonb not null default '[]'::jsonb;

-- Constrain known types but allow future values without another migration.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'labs_lab_type_check'
  ) then
    alter table public.labs
      add constraint labs_lab_type_check
      check (lab_type in ('guided', 'sandbox', 'challenge'));
  end if;
end $$;
