-- CRM v3: team logins, staff attendance and accounts.
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- Safe to re-run.
create table if not exists public.team_members (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null,
  phone text not null default '',
  designation text not null default '',
  joined text not null default '',
  salary numeric not null default 0,
  active boolean not null default true,
  can_login boolean not null default false,
  username text not null default '',
  password_hash text not null default '',
  is_admin boolean not null default false,
  areas jsonb not null default '[]',
  last_login text not null default '',
  login_fails integer not null default 0,
  locked_until text not null default ''
);
create unique index if not exists team_members_username_idx on public.team_members (lower(username)) where username <> '';

create table if not exists public.staff_attendance (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  member_id bigint not null references public.team_members (id),
  date text not null,
  status text not null,
  in_time text not null default '',
  out_time text not null default '',
  note text not null default '',
  by_name text not null default '',
  unique (member_id, date)
);
create index if not exists staff_attendance_date_idx on public.staff_attendance (date);

create table if not exists public.money_accounts (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null,
  kind text not null default 'Cash',
  opening_balance numeric not null default 0,
  modes jsonb not null default '[]', -- fee payment modes that land in this account
  active boolean not null default true
);
insert into public.money_accounts (name, kind, modes)
select * from (values
  ('Cash', 'Cash', '["Cash"]'::jsonb),
  ('Bank', 'Bank', '["UPI","Card","Bank transfer","Cheque","Online gateway"]'::jsonb)
) as v (name, kind, modes)
where not exists (select 1 from public.money_accounts);

create table if not exists public.account_entries (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  date text not null,
  kind text not null check (kind in ('income', 'expense', 'transfer')),
  amount numeric not null check (amount > 0),
  account_id bigint not null references public.money_accounts (id),
  to_account_id bigint references public.money_accounts (id),
  category text not null default '',
  party text not null default '',
  reference text not null default '',
  note text not null default '',
  member_id bigint references public.team_members (id),
  salary_month text not null default '',
  by_name text not null default '',
  updated_by text not null default ''
);
create index if not exists account_entries_date_idx on public.account_entries (date desc);
-- One salary payment per person per month.
create unique index if not exists account_entries_salary_idx on public.account_entries (member_id, salary_month) where salary_month <> '';

-- Who logged a call or changed a lead.
alter table public.crm_activities add column if not exists by_name text not null default '';

alter table public.team_members enable row level security;
alter table public.staff_attendance enable row level security;
alter table public.money_accounts enable row level security;
alter table public.account_entries enable row level security;
