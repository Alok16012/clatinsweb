-- CRM tables for the CLATians admin (students live in the LMS app).
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- Safe to re-run (IF NOT EXISTS everywhere).

-- ── CRM: lead pipeline fields ────────────────────────────────────────────────
-- Enquiries. Already there on the live site; created here for a fresh database.
create table if not exists public.leads (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null default '',
  phone text not null default '',
  email text not null default '',
  program text not null default '',
  exam text not null default '',
  message text not null default '',
  source text not null default ''
);
alter table public.leads enable row level security;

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

-- ── CRM v2: quotations, GST details, lead timeline, settings ─────────────────
alter table public.leads add column if not exists assigned_to text not null default '';

alter table public.invoices add column if not exists lead_id bigint;
alter table public.invoices add column if not exists quotation_id bigint;
alter table public.invoices add column if not exists bill_guardian text not null default '';
alter table public.invoices add column if not exists bill_state text not null default '';
alter table public.invoices add column if not exists bill_gstin text not null default '';
alter table public.invoices add column if not exists terms text not null default '';
-- Highest receipt number ever issued, so a deleted payment's number is never reused.
alter table public.invoices add column if not exists receipt_seq integer not null default 0;

create table if not exists public.quotations (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  number text not null unique,
  date text not null default '',
  valid_until text not null default '',
  subject text not null default '',
  lead_id bigint,
  invoice_id bigint,
  bill_name text not null default '',
  bill_guardian text not null default '',
  bill_phone text not null default '',
  bill_email text not null default '',
  bill_address text not null default '',
  bill_state text not null default '',
  bill_gstin text not null default '',
  items jsonb not null default '[]',
  discount numeric not null default 0,
  tax_percent numeric not null default 0,
  total numeric not null default 0,
  status text not null default 'draft',
  notes text not null default '',
  terms text not null default ''
);

create table if not exists public.crm_activities (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  lead_id bigint not null,
  type text not null default 'Note',
  text text not null default ''
);
create index if not exists crm_activities_lead_idx on public.crm_activities (lead_id, created_at desc);

create table if not exists public.crm_settings (
  id text primary key default 'main',
  content jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.quotations enable row level security;
alter table public.crm_activities enable row level security;
alter table public.crm_settings enable row level security;
