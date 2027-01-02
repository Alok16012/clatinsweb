'use client';
import { useState, useEffect } from 'react';
import { adminFetch } from '@/lib/adminFetch';

const MIGRATION_SQL = `-- Run this SQL in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/blnvhtfqpsqiyevxcuvf/sql

-- ── Courses table ─────────────────────────────────────────────
create table if not exists courses (
  slug text primary key,
  title text not null default '',
  category text not null default 'offline',
  icon text default '📚',
  color text default '#0056D2',
  bg text default '#E6FAF4',
  tagline text default '',
  overview text default '',
  duration text default '',
  batch_size text default '',
  mode text default '',
  fee text default '',
  emi text default '',
  features jsonb default '[]',
  includes jsonb default '[]',
  curriculum jsonb default '[]',
  who_for jsonb default '[]',
  testimonial jsonb default '{}',
  created_at timestamptz default now()
);

-- ── Batches table ─────────────────────────────────────────────
create table if not exists batches (
  slug text primary key,
  course_slug text default '',
  category text default 'offline',
  name text not null default '',
  exam text default '',
  batch_code text default '',
  start_date text default '',
  end_date text default '',
  duration text default '',
  schedule text default '',
  mode text default '',
  seats integer default 30,
  filled integer default 0,
  fee text default '',
  original_fee text,
  emi text default '',
  offer text,
  color text default '#0056D2',
  bg text default '#e8eeff',
  status text default 'upcoming',
  language text default 'Hinglish',
  batch_type text default '',
  chips jsonb default '[]',
  faculty jsonb default '[]',
  highlights jsonb default '[]',
  syllabus jsonb default '[]',
  description text default '',
  created_at timestamptz default now()
);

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

-- ── Blog API token: request log and rate limit ───────────────────────────────
create table if not exists public.blog_api_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  token_id text not null,
  method text not null,
  path text not null,
  status integer not null default 0, -- 0 = still running or crashed
  ip text not null default '',
  user_agent text not null default ''
);
create index if not exists blog_api_log_created_idx on public.blog_api_log (created_at desc);
alter table public.blog_api_log enable row level security;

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

-- ── Shifts, tests and teacher salaries ─────────────────────────────────────
-- Shifts inside a batch, the shift of each student, and the shift on each attendance mark.
alter table public.student_batches add column if not exists shifts jsonb not null default '[]';
alter table public.offline_students add column if not exists shift text not null default '';
alter table public.student_attendance add column if not exists shift text not null default '';
-- Who a test is for, its subject (empty = full mock test) and its time.
alter table public.offline_tests add column if not exists course text not null default '';
alter table public.offline_tests add column if not exists shift text not null default '';
alter table public.offline_tests add column if not exists subject text not null default '';
alter table public.offline_tests add column if not exists start_time text not null default '';
alter table public.offline_tests add column if not exists end_time text not null default '';
-- Teachers can be paid monthly, daily or per class, with one rate for online and one for offline classes.
alter table public.team_members add column if not exists pay_mode text not null default 'monthly';
alter table public.team_members add column if not exists day_rate numeric not null default 0;
alter table public.team_members add column if not exists rate_online numeric not null default 0;
alter table public.team_members add column if not exists rate_offline numeric not null default 0;
-- Offline classes a teacher took that day.
alter table public.staff_attendance add column if not exists classes integer not null default 0;
-- How much of an earlier advance this salary took back. An advance may cover a whole salary.
alter table public.account_entries add column if not exists advance_cut numeric not null default 0;
alter table public.account_entries drop constraint if exists account_entries_amount_check;
alter table public.account_entries add constraint account_entries_amount_check check (amount > 0 or (amount = 0 and advance_cut > 0));
notify pgrst, 'reload schema';
`;

interface Status {
  supabase: boolean;
  tables: Record<string, boolean>;
}

export default function SetupClient() {
  const [status, setStatus] = useState<Status | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  async function fetchStatus() {
    setLoading(true);
    try {
      const res = await adminFetch('/api/admin/db-status');
      const data = await res.json();
      setStatus(data);
    } catch {
      setStatus(null);
    }
    setLoading(false);
  }

  useEffect(() => { fetchStatus(); }, []);

  function copySQL() {
    navigator.clipboard.writeText(MIGRATION_SQL).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const allGood = Boolean(status?.supabase && Object.values(status.tables).every(Boolean));

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: '#1043E9' }}>Database Setup</h1>
        <p className="text-gray-500 text-sm mt-0.5">Check Supabase table status and run migrations</p>
      </div>

      {/* Status Card */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-black text-gray-800">Table Status</h2>
          <button
            onClick={fetchStatus}
            disabled={loading}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            {loading ? '⟳ Checking…' : '🔄 Re-check'}
          </button>
        </div>

        {loading ? (
          <div className="flex items-center gap-3 text-gray-400 text-sm py-4">
            <div className="w-4 h-4 border-2 border-gray-200 border-t-green-500 rounded-full animate-spin" />
            Checking Supabase connection…
          </div>
        ) : !status ? (
          <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl border border-red-100">
            ✗ Could not reach the API. Make sure you are logged in.
          </div>
        ) : !status.supabase ? (
          <div className="bg-amber-50 text-amber-700 text-sm px-4 py-3 rounded-xl border border-amber-100">
            ⚠ Supabase environment variables not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Netlify.
          </div>
        ) : (
          <div className="space-y-3">
            {Object.entries(status.tables).map(([table, exists]) => (
              <div key={table} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-3">
                  <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${exists ? 'bg-green-500' : 'bg-red-400'}`} />
                  <span className="font-mono text-sm text-gray-700">{table}</span>
                </div>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${exists ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
                  {exists ? '✓ Exists' : '✗ Missing'}
                </span>
              </div>
            ))}
          </div>
        )}

        {allGood && (
          <div className="mt-4 bg-green-50 text-green-700 text-sm px-4 py-3 rounded-xl border border-green-200 font-semibold">
            ✅ All tables ready — CMS, LMS and CRM data will save to Supabase!
          </div>
        )}
      </div>

      {/* Migration SQL */}
      {status && !allGood && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="font-black text-gray-800">Run Migration SQL</h2>
              <p className="text-sm text-gray-500 mt-0.5">
                Open the{' '}
                <a
                  href="https://supabase.com/dashboard/project/blnvhtfqpsqiyevxcuvf/sql/new"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline"
                  style={{ color: '#0056D2' }}
                >
                  Supabase SQL Editor ↗
                </a>
                , paste this SQL and click Run.
              </p>
            </div>
            <button
              onClick={copySQL}
              className="flex-shrink-0 px-4 py-2 rounded-xl text-sm font-bold text-white transition-all"
              style={{ background: copied ? '#16a34a' : '#0056D2' }}
            >
              {copied ? '✓ Copied!' : '📋 Copy SQL'}
            </button>
          </div>

          <pre className="bg-gray-900 text-green-300 text-xs rounded-xl p-4 overflow-auto max-h-96 font-mono leading-relaxed whitespace-pre">
            {MIGRATION_SQL}
          </pre>

          <div className="mt-4 p-4 rounded-xl bg-blue-50 border border-blue-100 text-sm text-blue-700">
            <strong>Steps:</strong>
            <ol className="list-decimal ml-4 mt-1 space-y-1">
              <li>Click <strong>Copy SQL</strong> above</li>
              <li>Open <a href="https://supabase.com/dashboard/project/blnvhtfqpsqiyevxcuvf/sql/new" target="_blank" className="font-semibold underline">Supabase SQL Editor</a></li>
              <li>Paste the SQL and click <strong>Run</strong></li>
              <li>Come back here and click <strong>Re-check</strong></li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
