-- =====================================================================
-- Om Jasoliya Portfolio : database schema, RLS and storage
-- Run this whole file once in: Supabase Dashboard > SQL Editor > New query
-- Safe to re-run (uses IF NOT EXISTS / DROP POLICY IF EXISTS).
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Admin allowlist. Only users listed here may write content.
-- Rows are inserted manually (see section "Authorize your admin" below).
-- ---------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users a where a.user_id = auth.uid());
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.admin_users enable row level security;
drop policy if exists "admin_users: admin read" on public.admin_users;
create policy "admin_users: admin read" on public.admin_users
  for select to authenticated using (public.is_admin());
-- no insert/update/delete policies: managed only through the SQL editor.

-- ---------------------------------------------------------------------
-- profiles (single public row)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 1 and 120),
  title text not null check (char_length(title) <= 240),
  hero_intro text not null default '' check (char_length(hero_intro) <= 1200),
  about text not null default '' check (char_length(about) <= 6000),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  linkedin_url text check (linkedin_url is null or linkedin_url ~* '^https://'),
  github_url text check (github_url is null or github_url ~* '^https://'),
  leetcode_username text check (leetcode_username is null or leetcode_username ~ '^[A-Za-z0-9_.-]{1,40}$'),
  profile_image_url text,
  profile_image_path text,
  resume_url text,
  resume_path text,
  resume_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- site_settings (single row)
-- ---------------------------------------------------------------------
create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  seo_title text not null default 'Om Jasoliya | Software Developer' check (char_length(seo_title) <= 120),
  seo_description text not null default '' check (char_length(seo_description) <= 320),
  default_theme text not null default 'dark' check (default_theme in ('dark','light')),
  hero_primary_cta text not null default 'View my projects' check (char_length(hero_primary_cta) <= 40),
  sections jsonb not null default '{"about":true,"education":true,"skills":true,"projects":true,"certificates":true,"achievements":true,"leetcode":true,"contact":true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_settings_updated on public.site_settings;
create trigger trg_settings_updated before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- skill_categories / skills
-- ---------------------------------------------------------------------
create table if not exists public.skill_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 80),
  display_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_skill_categories_updated on public.skill_categories;
create trigger trg_skill_categories_updated before update on public.skill_categories
  for each row execute function public.set_updated_at();

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.skill_categories(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  icon text check (icon is null or char_length(icon) <= 40),
  proficiency int check (proficiency is null or proficiency between 0 and 100),
  display_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category_id, name)
);
create index if not exists idx_skills_category on public.skills(category_id, display_order);
drop trigger if exists trg_skills_updated on public.skills;
create trigger trg_skills_updated before update on public.skills
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- projects
-- ---------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  description text not null default '' check (char_length(description) <= 4000),
  features text[] not null default '{}',
  technologies text[] not null default '{}',
  github_url text check (github_url is null or github_url ~* '^https?://'),
  live_url text check (live_url is null or live_url ~* '^https?://'),
  image_url text,
  image_path text,
  is_featured boolean not null default false,
  is_published boolean not null default true,
  display_order int not null default 0,
  project_date date,                -- optional: only shown when you set it
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_projects_order on public.projects(is_published, display_order);
drop trigger if exists trg_projects_updated on public.projects;
create trigger trg_projects_updated before update on public.projects
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- certificates
-- ---------------------------------------------------------------------
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  issuer text not null check (char_length(issuer) between 1 and 200),
  issue_date date,
  description text not null default '' check (char_length(description) <= 2000),
  category text not null default 'General' check (char_length(category) between 1 and 60),
  file_url text not null,
  file_path text not null,
  file_type text not null check (file_type in ('image','pdf')),
  thumbnail_url text,
  thumbnail_path text,
  is_published boolean not null default true,
  display_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_certificates_order on public.certificates(is_published, issue_date desc);
drop trigger if exists trg_certificates_updated on public.certificates;
create trigger trg_certificates_updated before update on public.certificates
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- education
-- ---------------------------------------------------------------------
create table if not exists public.education (
  id uuid primary key default gen_random_uuid(),
  institution text not null check (char_length(institution) between 1 and 200),
  qualification text check (qualification is null or char_length(qualification) <= 200),
  score_label text check (score_label is null or char_length(score_label) <= 30),
  score_value text check (score_value is null or char_length(score_value) <= 30),
  location text check (location is null or char_length(location) <= 120),
  start_date date,
  end_date date,
  display_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);
drop trigger if exists trg_education_updated on public.education;
create trigger trg_education_updated before update on public.education
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- achievements
-- ---------------------------------------------------------------------
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 300),
  description text not null default '' check (char_length(description) <= 2000),
  image_url text,
  image_path text,
  display_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_achievements_updated on public.achievements;
create trigger trg_achievements_updated before update on public.achievements
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- contact_messages (private: public may INSERT only, never read)
-- ---------------------------------------------------------------------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  subject text not null check (char_length(subject) between 1 and 200),
  message text not null check (char_length(message) between 10 and 5000),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_messages_created on public.contact_messages(created_at desc);

-- ---------------------------------------------------------------------
-- leetcode_stats (single row per username; written only by the Edge Function)
-- ---------------------------------------------------------------------
create table if not exists public.leetcode_stats (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  data jsonb,                       -- last successful fetch
  last_error text,                  -- last failure message, null on success
  last_attempt_at timestamptz,
  fetched_at timestamptz,           -- last SUCCESSFUL fetch
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_leetcode_updated on public.leetcode_stats;
create trigger trg_leetcode_updated before update on public.leetcode_stats
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['profiles','site_settings','skill_categories','skills','projects',
                            'certificates','education','achievements','contact_messages','leetcode_stats']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Public-readable content tables: anyone reads, only admin writes.
do $$
declare t text;
begin
  foreach t in array array['profiles','site_settings','skill_categories','skills','education',
                            'achievements','leetcode_stats']
  loop
    execute format('drop policy if exists "%1$s: public read" on public.%1$I', t);
    execute format('create policy "%1$s: public read" on public.%1$I for select to anon, authenticated using (true)', t);
    execute format('drop policy if exists "%1$s: admin insert" on public.%1$I', t);
    execute format('create policy "%1$s: admin insert" on public.%1$I for insert to authenticated with check (public.is_admin())', t);
    execute format('drop policy if exists "%1$s: admin update" on public.%1$I', t);
    execute format('create policy "%1$s: admin update" on public.%1$I for update to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('drop policy if exists "%1$s: admin delete" on public.%1$I', t);
    execute format('create policy "%1$s: admin delete" on public.%1$I for delete to authenticated using (public.is_admin())', t);
  end loop;
end $$;

-- leetcode_stats is written by the Edge Function with the service role (bypasses RLS),
-- so remove the admin write policies: the browser can never forge statistics.
drop policy if exists "leetcode_stats: admin insert" on public.leetcode_stats;
drop policy if exists "leetcode_stats: admin update" on public.leetcode_stats;
drop policy if exists "leetcode_stats: admin delete" on public.leetcode_stats;

-- Projects and certificates: public sees only published rows; admin sees everything.
do $$
declare t text;
begin
  foreach t in array array['projects','certificates']
  loop
    execute format('drop policy if exists "%1$s: public read published" on public.%1$I', t);
    execute format('create policy "%1$s: public read published" on public.%1$I for select to anon, authenticated using (is_published or public.is_admin())', t);
    execute format('drop policy if exists "%1$s: admin insert" on public.%1$I', t);
    execute format('create policy "%1$s: admin insert" on public.%1$I for insert to authenticated with check (public.is_admin())', t);
    execute format('drop policy if exists "%1$s: admin update" on public.%1$I', t);
    execute format('create policy "%1$s: admin update" on public.%1$I for update to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('drop policy if exists "%1$s: admin delete" on public.%1$I', t);
    execute format('create policy "%1$s: admin delete" on public.%1$I for delete to authenticated using (public.is_admin())', t);
  end loop;
end $$;

-- Contact messages: anyone may submit, only admin may read / mark / delete.
drop policy if exists "contact_messages: anyone can submit" on public.contact_messages;
create policy "contact_messages: anyone can submit" on public.contact_messages
  for insert to anon, authenticated
  with check (is_read = false);
drop policy if exists "contact_messages: admin read" on public.contact_messages;
create policy "contact_messages: admin read" on public.contact_messages
  for select to authenticated using (public.is_admin());
drop policy if exists "contact_messages: admin update" on public.contact_messages;
create policy "contact_messages: admin update" on public.contact_messages
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "contact_messages: admin delete" on public.contact_messages;
create policy "contact_messages: admin delete" on public.contact_messages
  for delete to authenticated using (public.is_admin());

-- Table privileges: least privilege on top of RLS.
revoke all on all tables in schema public from anon, authenticated;
grant select on public.profiles, public.site_settings, public.skill_categories, public.skills,
  public.projects, public.certificates, public.education, public.achievements,
  public.leetcode_stats to anon, authenticated;
grant insert on public.contact_messages to anon, authenticated;
grant select, update, delete on public.contact_messages to authenticated;
grant insert, update, delete on public.profiles, public.site_settings, public.skill_categories,
  public.skills, public.projects, public.certificates, public.education, public.achievements
  to authenticated;
grant select on public.admin_users to authenticated;
-- The Edge Function uses the service role (bypasses RLS) to write LeetCode stats and read the admin list.
grant all on all tables in schema public to service_role;

-- ---------------------------------------------------------------------
-- Storage buckets (public read, size + MIME limits enforced by Supabase)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('profile-images', 'profile-images', true,  3145728,  array['image/jpeg','image/png','image/webp']),
  ('project-images', 'project-images', true,  5242880,  array['image/jpeg','image/png','image/webp']),
  ('certificates',   'certificates',   true,  10485760, array['image/jpeg','image/png','application/pdf']),
  ('resumes',        'resumes',        true,  5242880,  array['application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Public buckets serve objects by URL without a SELECT policy. We deliberately
-- add NO anon select policy, so the bucket cannot be listed; only the admin can.
do $$
declare b text;
begin
  foreach b in array array['profile-images','project-images','certificates','resumes']
  loop
    execute format('drop policy if exists "%s: admin read" on storage.objects', b);
    execute format($p$create policy "%s: admin read" on storage.objects for select to authenticated using (bucket_id = %L and public.is_admin())$p$, b, b);
    execute format('drop policy if exists "%s: admin insert" on storage.objects', b);
    execute format($p$create policy "%s: admin insert" on storage.objects for insert to authenticated with check (bucket_id = %L and public.is_admin())$p$, b, b);
    execute format('drop policy if exists "%s: admin update" on storage.objects', b);
    execute format($p$create policy "%s: admin update" on storage.objects for update to authenticated using (bucket_id = %L and public.is_admin()) with check (bucket_id = %L and public.is_admin())$p$, b, b, b);
    execute format('drop policy if exists "%s: admin delete" on storage.objects', b);
    execute format($p$create policy "%s: admin delete" on storage.objects for delete to authenticated using (bucket_id = %L and public.is_admin())$p$, b, b);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Dashboard counts (admin only) in one round trip
-- ---------------------------------------------------------------------
create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'projects', (select count(*) from projects),
    'certificates', (select count(*) from certificates),
    'skills', (select count(*) from skills),
    'achievements', (select count(*) from achievements),
    'messages', (select count(*) from contact_messages),
    'unread_messages', (select count(*) from contact_messages where not is_read),
    'last_update', greatest(
      (select max(updated_at) from profiles),
      (select max(updated_at) from projects),
      (select max(updated_at) from certificates),
      (select max(updated_at) from skills),
      (select max(updated_at) from achievements),
      (select max(updated_at) from education),
      (select max(updated_at) from site_settings))
  );
end $$;
revoke all on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated;
