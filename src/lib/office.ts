/** Team, attendance and accounts: types and pure helpers (safe for client and server). */
import type { Area } from './access';
import { todayISO, type Invoice } from './crm';

/* ── Team ────────────────────────────────────────────────────────────────── */

/** The stored row. Never send this to the browser: it holds the password hash. */
export type MemberRow = {
  id: number; created_at: string; name: string; phone: string; designation: string; joined: string; salary: number; active: boolean;
  can_login: boolean; username: string; password_hash: string; is_admin: boolean; areas: Area[]; takes_leads: boolean; role_id: number | null;
  last_login: string; login_fails: number; locked_until: string;
};
export type Member = Omit<MemberRow, 'password_hash' | 'login_fails' | 'locked_until' | 'created_at'>;
/** All that attendance needs to know about a person. */
export type StaffName = Pick<MemberRow, 'id' | 'name' | 'designation' | 'joined' | 'active'>;

/* ── Attendance ──────────────────────────────────────────────────────────── */

export const ATTENDANCE = [
  { value: 'present', short: 'P',  label: 'Present',  color: '#0F7A4E', bg: '#CAF4DE' },
  { value: 'half',    short: 'HD', label: 'Half day', color: '#A1450F', bg: '#FDF0DC' },
  { value: 'absent',  short: 'A',  label: 'Absent',   color: '#B42318', bg: '#FEE4E2' },
  { value: 'leave',   short: 'L',  label: 'Paid leave', color: '#7C3AED', bg: '#EDE9FE' },
  { value: 'holiday', short: 'H',  label: 'Holiday',  color: '#6B7280', bg: '#F3F4F6' },
] as const;
export type AttendanceStatus = (typeof ATTENDANCE)[number]['value'];
export type Attendance = { member_id: number; date: string; status: AttendanceStatus; in_time: string; out_time: string; note: string };

export const isDate = (v: unknown): v is string => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};
export const isMonth = (v: unknown): v is string => typeof v === 'string' && isDate(`${v}-01`);
/** Every date of a month: '2026-02' → ['2026-02-01', … '2026-02-28'] */
export function monthDays(month: string): string[] {
  const [y, m] = month.split('-').map(Number);
  return Array.from({ length: new Date(Date.UTC(y, m, 0)).getUTCDate() }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
}
export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}
export const monthLabel = (month: string, style: 'long' | 'short' = 'long') => new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-IN', { month: style, year: 'numeric', timeZone: 'UTC' });

/** One person's month, from the day they joined up to today. */
export function monthSummary(member: Pick<StaffName, 'id' | 'joined'>, month: string, records: Attendance[]) {
  const days = monthDays(month), today = todayISO();
  const byDate = new Map(records.filter((r) => r.member_id === member.id).map((r) => [r.date, r]));
  const count: Record<AttendanceStatus, number> = { present: 0, half: 0, absent: 0, leave: 0, holiday: 0 };
  let beforeJoining = 0, notMarked = 0;
  for (const d of days) {
    if (member.joined && d < member.joined) { beforeJoining++; continue; }
    const r = byDate.get(d);
    if (r) count[r.status]++;
    else if (d <= today) notMarked++;
  }
  return { days: days.length, ...count, beforeJoining, notMarked, byDate };
}

/** Salary for the month less absent days, half of half days, and days before joining. */
export function salaryDue(salary: number, s: Pick<ReturnType<typeof monthSummary>, 'days' | 'absent' | 'half' | 'beforeJoining'>): number {
  return Math.max(0, Math.round((salary * (s.days - s.absent - s.half / 2 - s.beforeJoining)) / s.days));
}

/** What a salary was made of on the day it was paid. Kept with the payment, so later changes do not alter an old slip. */
export type Slip = {
  name: string; designation: string; joined: string; salary: number; due: number; extra: number; extra_note: string; less: number; less_note: string;
  days: number; present: number; half: number; absent: number; leave: number; holiday: number; notMarked: number; beforeJoining: number;
};
export const slipOf = (m: Pick<Member, 'id' | 'name' | 'designation' | 'joined' | 'salary'>, month: string, records: Attendance[]): Slip => {
  const { days, present, half, absent, leave, holiday, notMarked, beforeJoining } = monthSummary(m, month, records), s = { days, present, half, absent, leave, holiday, notMarked, beforeJoining };
  return { name: m.name, designation: m.designation ?? '', joined: m.joined ?? '', salary: Number(m.salary) || 0, due: salaryDue(Number(m.salary) || 0, s), extra: 0, extra_note: '', less: 0, less_note: '', ...s };
};

/* ── Accounts ────────────────────────────────────────────────────────────── */

export const ACCOUNT_KINDS = ['Cash', 'Bank', 'UPI / Wallet'] as const;
/** Where money is kept. Fee payments land here by their payment mode. */
export type MoneyAccount = { id: number; name: string; kind: string; opening_balance: number; modes: string[]; active: boolean };

export const ENTRY_KINDS = [
  { value: 'income',   label: 'Income',   color: '#0F7A4E', bg: '#CAF4DE' },
  { value: 'expense',  label: 'Expense',  color: '#B42318', bg: '#FEE4E2' },
  { value: 'transfer', label: 'Transfer', color: '#0056D2', bg: '#E7EEFF' },
] as const;
export type EntryKind = (typeof ENTRY_KINDS)[number]['value'];
export const EXPENSE_CATEGORIES = ['Rent', 'Salary', 'Electricity', 'Internet & phone', 'Marketing', 'Study material', 'Stationery', 'Maintenance', 'Travel', 'Tea & refreshments', 'Software', 'Tax & fees', 'Fee refund', 'Other'];
export const INCOME_CATEGORIES = ['Book sale', 'Test series', 'Workshop', 'Owner investment', 'Interest', 'Other income'];
export const FEES = 'Student fees';

export type Entry = {
  id: number; created_at: string; date: string; kind: EntryKind; amount: number;
  account_id: number; to_account_id: number | null; category: string; party: string; reference: string; note: string;
  member_id: number | null; salary_month: string; by_name: string; updated_by: string;
};

/** One line in the account book: a fee payment, or an entry made in Accounts. */
export type LedgerRow = Pick<Entry, 'date' | 'kind' | 'amount' | 'to_account_id' | 'category' | 'party' | 'reference' | 'note'> & {
  key: string; account_id: number | null; by: string; entry?: Entry; invoice_id?: number;
};

export function buildLedger(invoices: Invoice[], entries: Entry[], accounts: MoneyAccount[]): LedgerRow[] {
  const byMode = new Map(accounts.flatMap((a) => a.modes.map((m) => [m, a.id] as const)));
  const fees = invoices.flatMap((i) => i.payments.map((p, n): LedgerRow => ({
    key: `p${i.id}-${p.receipt ?? n}`, date: p.date, kind: 'income', amount: Number(p.amount) || 0,
    account_id: byMode.get(p.mode) ?? null, to_account_id: null, category: FEES, party: i.bill_name,
    reference: p.receipt ?? i.number, note: [p.mode, p.reference, i.status === 'cancelled' ? 'invoice cancelled' : ''].filter(Boolean).join(' · '),
    by: p.by ?? '', invoice_id: i.id,
  })));
  const rows = entries.map((e): LedgerRow => ({
    key: `e${e.id}`, date: e.date, kind: e.kind, amount: e.amount, account_id: e.account_id, to_account_id: e.to_account_id,
    category: e.kind === 'transfer' ? 'Transfer' : e.category, party: e.party, reference: e.reference, note: e.note, by: e.by_name, entry: e,
  }));
  return [...fees, ...rows].sort((a, b) => b.date.localeCompare(a.date) || b.key.localeCompare(a.key));
}

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const sumOf = (rows: LedgerRow[], kind: EntryKind) => r2(rows.reduce((s, r) => s + (r.kind === kind ? r.amount : 0), 0));

export function accountBalance(a: Pick<MoneyAccount, 'id' | 'opening_balance'>, rows: LedgerRow[]): number {
  return r2(rows.reduce((s, r) => {
    if (r.kind === 'transfer') return s + (r.to_account_id === a.id ? r.amount : 0) - (r.account_id === a.id ? r.amount : 0);
    return r.account_id !== a.id ? s : r.kind === 'income' ? s + r.amount : s - r.amount;
  }, a.opening_balance));
}
