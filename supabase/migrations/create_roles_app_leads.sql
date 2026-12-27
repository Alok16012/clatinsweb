-- CRM v6: roles made by the admin, and leads from the app / LMS.
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- Safe to re-run. Run after create_lead_forms.sql.
create table if not exists public.crm_roles (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null,
  about text not null default '',
  areas jsonb not null default '[]'
);
create unique index if not exists crm_roles_name_idx on public.crm_roles (lower(name));
alter table public.crm_roles enable row level security;
alter table public.team_members add column if not exists role_id bigint;

-- Which app / LMS enquiries have already been brought in, so none comes twice.
create table if not exists public.lms_leads (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  lms_id text not null unique
);
alter table public.lms_leads enable row level security;
