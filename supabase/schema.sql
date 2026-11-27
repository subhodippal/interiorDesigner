-- RoomCraft (interior designer) — Supabase schema (schema "interiordesigner" in OneDB)
-- 1. Run OneDB/platform.sql first (shared profiles + helpers).
-- 2. Run this file in Supabase Dashboard → SQL Editor → New query.
-- 3. Add "interiordesigner" under Project Settings → Data API → Exposed schemas.
-- Safe to re-run: it drops and recreates policies/triggers and only creates tables that don't exist yet.

create extension if not exists pgcrypto with schema extensions;

create schema if not exists interiordesigner;
grant usage on schema interiordesigner to anon, authenticated, service_role;

-- ---------- Tables ----------

-- One row per project (floor plan + furniture as JSON).
create table if not exists interiordesigner.projects (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  owner_email text,
  name        text not null default 'Untitled project',
  data        jsonb not null default '{}'::jsonb,
  thumb       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Who a project is shared with (by Google e-mail) and what they may do.
create table if not exists interiordesigner.project_shares (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references interiordesigner.projects(id) on delete cascade,
  email       text not null,
  role        text not null default 'view' check (role in ('view', 'edit')),
  created_at  timestamptz not null default now(),
  unique (project_id, email)
);
create index if not exists project_shares_email_idx on interiordesigner.project_shares (email);

-- Recycle bin: deleting a project only stamps deleted_at; it is removed for good 30 days later.
alter table interiordesigner.projects add column if not exists deleted_at timestamptz;

alter table interiordesigner.projects enable row level security;
alter table interiordesigner.project_shares enable row level security;

-- ---------- Helpers ----------
-- (security definer avoids recursive policy evaluation between the two tables)
create or replace function interiordesigner.my_email() returns text
  language sql stable as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

create or replace function interiordesigner.is_project_owner(pid uuid) returns boolean
  language sql stable security definer set search_path = interiordesigner
  as $$ select exists (select 1 from interiordesigner.projects where id = pid and owner = auth.uid()) $$;

-- ---------- Row level security ----------
-- projects: the owner, or anyone the project was shared with
drop policy if exists "projects_select" on interiordesigner.projects;
create policy "projects_select" on interiordesigner.projects for select to authenticated using (
  owner = auth.uid()                                   -- the owner also sees their deleted projects (recycle bin)
  or (deleted_at is null and exists (select 1 from interiordesigner.project_shares s where s.project_id = projects.id and s.email = interiordesigner.my_email()))
);
drop policy if exists "projects_insert" on interiordesigner.projects;
create policy "projects_insert" on interiordesigner.projects for insert to authenticated with check (owner = auth.uid());
drop policy if exists "projects_update" on interiordesigner.projects;
create policy "projects_update" on interiordesigner.projects for update to authenticated using (
  owner = auth.uid()
  or (deleted_at is null and exists (select 1 from interiordesigner.project_shares s where s.project_id = projects.id and s.email = interiordesigner.my_email() and s.role = 'edit'))
);
drop policy if exists "projects_delete" on interiordesigner.projects;
create policy "projects_delete" on interiordesigner.projects for delete to authenticated using (owner = auth.uid());

-- shares: the owner manages them, a shared person can see their own row
drop policy if exists "shares_select" on interiordesigner.project_shares;
create policy "shares_select" on interiordesigner.project_shares for select to authenticated
  using (interiordesigner.is_project_owner(project_id) or email = interiordesigner.my_email());
drop policy if exists "shares_insert" on interiordesigner.project_shares;
create policy "shares_insert" on interiordesigner.project_shares for insert to authenticated
  with check (interiordesigner.is_project_owner(project_id));
drop policy if exists "shares_update" on interiordesigner.project_shares;
create policy "shares_update" on interiordesigner.project_shares for update to authenticated
  using (interiordesigner.is_project_owner(project_id));
drop policy if exists "shares_delete" on interiordesigner.project_shares;
create policy "shares_delete" on interiordesigner.project_shares for delete to authenticated
  using (interiordesigner.is_project_owner(project_id));

-- ---------- Triggers ----------
-- Keep the owner fixed and let the server stamp updated_at.
create or replace function interiordesigner.projects_before_update() returns trigger language plpgsql as $$
begin
  new.owner := old.owner; new.owner_email := old.owner_email; new.updated_at := now();
  if auth.uid() is distinct from old.owner then new.deleted_at := old.deleted_at; end if;   -- only the owner can delete / restore
  return new;
end $$;
drop trigger if exists projects_before_update on interiordesigner.projects;
create trigger projects_before_update before update on interiordesigner.projects
  for each row execute function interiordesigner.projects_before_update();

-- ---------- Recycle bin clean-up ----------
-- Removes projects that have been in the bin for more than 30 days. The app calls it when it opens;
-- it is also scheduled daily below when the pg_cron extension is available.
create or replace function interiordesigner.purge_deleted() returns void
  language sql security definer set search_path = interiordesigner
  as $$ delete from interiordesigner.projects where deleted_at is not null and deleted_at < now() - interval '30 days' $$;

do $$
begin
  perform cron.schedule('interiordesigner-purge', '17 3 * * *', 'select interiordesigner.purge_deleted()');
exception when others then null;     -- no pg_cron: the app's own clean-up is enough
end $$;

-- ---------- Privileges ----------
-- Only signed-in people touch the tables; row level security decides which rows.
grant select, insert, update, delete on all tables in schema interiordesigner to authenticated, service_role;
grant execute on all functions in schema interiordesigner to authenticated, service_role;
