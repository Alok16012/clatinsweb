-- CRM tables for the CLATians admin (students live in the LMS app).
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- Safe to re-run (IF NOT EXISTS everywhere).

-- ── CRM: lead pipeline fields ────────────────────────────────────────────────
alter table public.leads add column if not exists source text not null default 'contact';
alter table public.leads add column if not exists status text not null default 'new';
alter table public.leads add column if not exists notes text not null default '';
alter table public.leads add column if not exists follow_up text not null default '';
alter table public.leads add column if not exists city text not null default '';
alter table public.leads add column if not exists updated_at timestamptz not null default now();

-- ── CRM: invoices with offline/online payments ───────────────────────────────
create table if not exists public.invoices (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  number text not null unique,
  date text not null default '',
  due_date text not null default '',
  student_id bigint,
  bill_name text not null default '',
  bill_phone text not null default '',
  bill_email text not null default '',
  bill_address text not null default '',
  items jsonb not null default '[]',
  discount numeric not null default 0,
  tax_percent numeric not null default 0,
  total numeric not null default 0,
  paid numeric not null default 0,
  status text not null default 'unpaid',
  payments jsonb not null default '[]',
  notes text not null default ''
);

alter table public.invoices enable row level security;
