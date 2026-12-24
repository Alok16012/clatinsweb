-- CRM v4: offline students, batches, attendance, tests and fee instalments.
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- Safe to re-run. Online students stay in the LMS app.
create table if not exists public.student_batches (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null,
  course text not null default '',
  room text not null default '',
  capacity integer not null default 0,
  start_date text not null default '',
  end_date text not null default '',
  timetable jsonb not null default '[]', -- [{ day 1-7, from, to, subject, teacher }]
  active boolean not null default true
);
create unique index if not exists student_batches_name_idx on public.student_batches (lower(name));

create table if not exists public.offline_students (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  roll text not null unique,
  name text not null,
  phone text not null default '',
  email text not null default '',
  dob text not null default '',
  guardian_name text not null default '',
  guardian_phone text not null default '',
  address text not null default '',
  school text not null default '',
  target text not null default '',
  batch_id bigint references public.student_batches (id),
  joined text not null default '',
  status text not null default 'active',
  left_on text not null default '',
  documents jsonb not null default '[]',
  kit jsonb not null default '[]', -- [{ item, date }]
  notes text not null default '',
  lead_id bigint
);
create unique index if not exists offline_students_lead_idx on public.offline_students (lead_id) where lead_id is not null;

create table if not exists public.student_attendance (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  student_id bigint not null references public.offline_students (id),
  batch_id bigint not null references public.student_batches (id),
  date text not null,
  status text not null,
  by_name text not null default '',
  unique (student_id, date)
);
create index if not exists student_attendance_date_idx on public.student_attendance (date);

create table if not exists public.offline_tests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null,
  date text not null,
  batch_id bigint references public.student_batches (id), -- empty = all batches
  sections jsonb not null default '[]', -- [{ name, max }]
  by_name text not null default ''
);

create table if not exists public.test_marks (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  test_id bigint not null references public.offline_tests (id) on delete cascade,
  student_id bigint not null references public.offline_students (id),
  marks jsonb not null default '[]', -- one number per section
  total numeric not null default 0,
  unique (test_id, student_id)
);

-- Fee instalments: [{ date, amount }]
alter table public.invoices add column if not exists installments jsonb not null default '[]';

alter table public.student_batches enable row level security;
alter table public.offline_students enable row level security;
alter table public.student_attendance enable row level security;
alter table public.offline_tests enable row level security;
alter table public.test_marks enable row level security;
