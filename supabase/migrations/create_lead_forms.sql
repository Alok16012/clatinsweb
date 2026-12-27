-- CRM v5: lead forms with a public link, more lead details, automatic sharing of new leads.
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- Safe to re-run. Run after create_team_accounts.sql.
create table if not exists public.lead_forms (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  slug text not null unique,
  title text not null,
  subtitle text not null default '',
  source text not null default 'form',
  fields jsonb not null default '[]', -- [{ key, label, type, required, options }]
  success_message text not null default '',
  assign_to text not null default '', -- empty = shared among people who take new leads
  active boolean not null default true
);
alter table public.lead_forms enable row level security;

-- Parent, class, school, answers from a form, reason for losing the lead.
alter table public.leads add column if not exists details jsonb not null default '{}';
create index if not exists leads_assigned_idx on public.leads (assigned_to);

-- New leads are shared equally among the people with this on.
alter table public.team_members add column if not exists takes_leads boolean not null default false;
