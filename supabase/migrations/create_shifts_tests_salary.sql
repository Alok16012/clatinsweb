-- CRM: batch shifts, test details, teacher pay modes and salary advances.
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run. Safe to re-run.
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
