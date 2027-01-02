/** Team, attendance and accounts: types and pure helpers (safe for client and server). */
import type { Area } from './access';
import { inr, lateSum, todayISO, type Invoice } from './crm';

/* ── Team ────────────────────────────────────────────────────────────────── */

/** Teachers can be paid by the month, the day or the class. Everyone else is paid by the month. */
export const PAY_MODES = [{ value: 'monthly', label: 'Monthly' }, { value: 'daily', label: 'Daily' }, { value: 'class', label: 'Per class' }] as const;
export type PayMode = (typeof PAY_MODES)[number]['value'];
export const teaches = (designation: string) => /teach|facult|tutor|professor|lecturer|mentor|शिक्षक/i.test(designation);

/** The stored row. Never send this to the browser: it holds the password hash. */
export type MemberRow = {
  id: number; created_at: string; name: string; phone: string; designation: string; joined: string; salary: number; active: boolean;
  can_login: boolean; username: string; password_hash: string; is_admin: boolean; areas: Area[]; takes_leads: boolean; role_id: number | null;
  pay_mode: PayMode; day_rate: number; rate_online: number; rate_offline: number;
  last_login: string; login_fails: number; locked_until: string;
};
export type Member = Omit<MemberRow, 'password_hash' | 'login_fails' | 'locked_until' | 'created_at'>;
/** All that attendance needs to know about a person. */
export type StaffName = Pick<MemberRow, 'id' | 'name' | 'designation' | 'joined' | 'active'> & { /** Their offline classes are written down each day. */ per_class: boolean };

/* ── Attendance ──────────────────────────────────────────────────────────── */

export const ATTENDANCE = [
  { value: 'present', short: 'P',  label: 'Present',  color: '#0F7A4E', bg: '#CAF4DE' },
  { value: 'half',    short: 'HD', label: 'Half day', color: '#A1450F', bg: '#FDF0DC' },
  { value: 'absent',  short: 'A',  label: 'Absent',   color: '#B42318', bg: '#FEE4E2' },
  { value: 'leave',   short: 'L',  label: 'Paid leave', color: '#7C3AED', bg: '#EDE9FE' },
  { value: 'holiday', short: 'H',  label: 'Holiday',  color: '#6B7280', bg: '#F3F4F6' },
] as const;
export type AttendanceStatus = (typeof ATTENDANCE)[number]['value'];
export type Attendance = { member_id: number; date: string; status: AttendanceStatus; in_time: string; out_time: string; note: string; /** Offline classes taken, written by the office. */ classes: number; /** Live classes taken, counted from the app. */ online: number };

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
  let beforeJoining = 0, notMarked = 0, online = 0, offline = 0;
  for (const d of days) {
    if (member.joined && d < member.joined) { beforeJoining++; continue; }
    const r = byDate.get(d);
    if (r) { if (r.status) count[r.status]++; else if (d <= today) notMarked++; online += r.online; offline += r.classes; }
    else if (d <= today) notMarked++;
  }
  return { days: days.length, ...count, beforeJoining, notMarked, online, offline, byDate };
}

export type Pay = Pick<Member, 'salary' | 'pay_mode' | 'day_rate' | 'rate_online' | 'rate_offline'>;
export const hasPay = (m: Pay) => (m.pay_mode === 'class' ? m.rate_online + m.rate_offline : m.pay_mode === 'daily' ? m.day_rate : m.salary) > 0;
/** How someone is paid, in words. */
export const payLabel = (m: Pay) => (!hasPay(m) ? '' : m.pay_mode === 'class' ? `${inr(m.rate_online)} an online, ${inr(m.rate_offline)} an offline class` : m.pay_mode === 'daily' ? `${inr(m.day_rate)}/day` : `${inr(m.salary)}/month`);

/**
 * Monthly: the salary less absent days, half of half days, and days before joining.
 * Daily: days present or on paid leave, and half of half days. Per class: the classes taken.
 */
export function salaryDue(m: Pay, s: Pick<ReturnType<typeof monthSummary>, 'days' | 'present' | 'leave' | 'absent' | 'half' | 'beforeJoining' | 'online' | 'offline'>): number {
  const salary = m.salary;
  if (m.pay_mode === 'class') return Math.round(s.online * m.rate_online + s.offline * m.rate_offline);
  if (m.pay_mode === 'daily') return Math.round(m.day_rate * (s.present + s.leave + s.half / 2));
  return Math.max(0, Math.round((salary * (s.days - s.absent - s.half / 2 - s.beforeJoining)) / s.days));
}

/** What a salary was made of on the day it was paid. Kept with the payment, so later changes do not alter an old slip. */
export type Slip = {
  name: string; designation: string; joined: string; salary: number; due: number; extra: number; extra_note: string; less: number; less_note: string;
  days: number; present: number; half: number; absent: number; leave: number; holiday: number; notMarked: number; beforeJoining: number;
  /** Missing on slips made before these existed. */
  pay_mode?: PayMode; day_rate?: number; rate_online?: number; rate_offline?: number; online?: number; offline?: number; advance?: number;
};
export const slipOf = (m: Pick<Member, 'id' | 'name' | 'designation' | 'joined'> & Pay, month: string, records: Attendance[]): Slip => {
  const { days, present, half, absent, leave, holiday, notMarked, beforeJoining, online, offline } = monthSummary(m, month, records), s = { days, present, half, absent, leave, holiday, notMarked, beforeJoining, online, offline };
  return { name: m.name, designation: m.designation ?? '', joined: m.joined ?? '', salary: m.salary, pay_mode: m.pay_mode, day_rate: m.day_rate, rate_online: m.rate_online, rate_offline: m.rate_offline, due: salaryDue(m, s), extra: 0, extra_note: '', less: 0, less_note: '', ...s };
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
/** `Fee refund` is not offered: a student's refund is given on their profile, and comes here by itself. */
export const EXPENSE_CATEGORIES = ['Rent', 'Salary', 'Electricity', 'Internet & phone', 'Marketing', 'Study material', 'Stationery', 'Maintenance', 'Travel', 'Tea & refreshments', 'Software', 'Tax & fees', 'Owner withdrawal', 'Loan repayment', 'Other'];
export const INCOME_CATEGORIES = ['Book sale', 'Test series', 'Workshop', 'Interest', 'Owner investment', 'Loan received', 'Other income'];
/** Money that moves the balance but is neither earned nor spent, so it stays out of the profit. */
export const NOT_PROFIT = ['Owner investment', 'Loan received', 'Owner withdrawal', 'Loan repayment'];
export const REFUND = 'Fee refund';
/** Money given before the salary was due. It is taken back from later salaries. */
export const ADVANCE = 'Salary advance';
/** What each person still has to give back of their advances. */
export function advancesLeft(entries: Entry[]): Map<number, number> {
  const left = new Map<number, number>();
  for (const e of entries) if (e.member_id) left.set(e.member_id, Math.round(((left.get(e.member_id) ?? 0) + (e.category === ADVANCE ? e.amount : 0) - e.advance_cut) * 100) / 100);
  return left;
}
export const FEES = 'Student fees';

export type Entry = {
  id: number; created_at: string; date: string; kind: EntryKind; amount: number;
  account_id: number; to_account_id: number | null; category: string; party: string; reference: string; note: string;
  member_id: number | null; salary_month: string; /** Part of an advance that this salary took back. */ advance_cut: number; by_name: string; updated_by: string;
};

/** One line in the account book: a fee payment, a refund, or an entry made in Accounts. */
export type LedgerRow = Pick<Entry, 'date' | 'kind' | 'amount' | 'to_account_id' | 'category' | 'party' | 'reference' | 'note'> & {
  key: string; voucher: string; account_id: number | null; by: string; entry?: Entry; invoice_id?: number; /** Where a fee without a receipt number stands on its invoice. */ at?: number; order: string;
};
const pad = (n: number) => String(n).padStart(9, '0');

/** Everything that moved money, newest first. Within a day: fees, then entries in the order they were made, then refunds. */
export function buildLedger(invoices: Invoice[], entries: Entry[], accounts: MoneyAccount[]): LedgerRow[] {
  const byMode = new Map(accounts.flatMap((a) => a.modes.map((m) => [m, a.id] as const))), known = new Set(accounts.map((a) => a.id));
  // The account is fixed when the money is recorded; older payments follow their mode.
  const where = (p: { mode: string; account_id?: number }) => (p.account_id && known.has(p.account_id) ? p.account_id : byMode.get(p.mode) ?? null);
  const closed = (i: Invoice) => (i.status === 'cancelled' ? 'invoice cancelled' : '');
  const fees = invoices.flatMap((i) => i.payments.map((p, n): LedgerRow => ({
    key: `p${i.id}-${p.receipt ?? n}`, order: `${p.date} 1 ${pad(i.id)} ${pad(n)}`, voucher: p.receipt ?? i.number, date: p.date, kind: 'income', amount: Number(p.amount) || 0,
    account_id: where(p), to_account_id: null, category: FEES, party: i.bill_name,
    reference: p.reference, note: [p.mode, lateSum(p.late) > 0 && `with ${inr(lateSum(p.late))} late fine`, closed(i)].filter(Boolean).join(' · '), by: p.by ?? '', invoice_id: i.id, ...(p.receipt ? {} : { at: n }),
  })));
  const refunds = invoices.flatMap((i) => (i.refunds ?? []).map((r, n): LedgerRow => ({
    key: `r${i.id}-${r.voucher}`, order: `${r.date} 3 ${pad(i.id)} ${pad(n)}`, voucher: r.voucher, date: r.date, kind: 'expense', amount: r.amount,
    account_id: where(r), to_account_id: null, category: REFUND, party: i.bill_name,
    reference: r.reference, note: [r.mode, r.reason].filter(Boolean).join(' · '), by: r.by ?? '', invoice_id: i.id,
  })));
  const rows = entries.map((e): LedgerRow => ({
    key: `e${e.id}`, order: `${e.date} 2 ${pad(e.id)}`, voucher: `V-${String(e.id).padStart(4, '0')}`, date: e.date, kind: e.kind, amount: e.amount, account_id: e.account_id, to_account_id: e.to_account_id,
    category: e.kind === 'transfer' ? 'Transfer' : e.category, party: e.party, reference: e.reference, note: e.note, by: e.by_name, entry: e,
  }));
  return [...fees, ...rows, ...refunds].sort((a, b) => (a.order < b.order ? 1 : a.order > b.order ? -1 : 0));
}

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
/** Earned or spent in these rows. Owner's money, loans and transfers are left out. */
export const sumOf = (rows: LedgerRow[], kind: 'income' | 'expense') => r2(rows.reduce((s, r) => s + (r.kind === kind && !NOT_PROFIT.includes(r.category) ? r.amount : 0), 0));
/** Fees received less fees given back. */
export const netFees = (rows: LedgerRow[]) => r2(rows.reduce((s, r) => s + (r.category === FEES ? r.amount : r.category === REFUND && r.kind === 'expense' ? -r.amount : 0), 0));

/** What a row puts into and takes out of one account, or of all accounts together (0), where a transfer changes nothing. */
function moved(r: LedgerRow, account: number): [into: number, out: number] {
  if (r.kind === 'transfer') return account ? [r.to_account_id === account ? r.amount : 0, r.account_id === account ? r.amount : 0] : [0, 0];
  if (account && r.account_id !== account) return [0, 0];
  return r.kind === 'income' ? [r.amount, 0] : [0, r.amount];
}
export const accountBalance = (a: Pick<MoneyAccount, 'id' | 'opening_balance'>, rows: LedgerRow[]) =>
  r2(rows.reduce((s, r) => { const [i, o] = moved(r, a.id); return s + i - o; }, a.opening_balance));

export type BookLine = LedgerRow & { into: number; out: number; balance: number };
/** The book of one account, or of all (0), between two dates: what was there, every line with the balance after it, what is left. Oldest first. */
export function statement(rows: LedgerRow[], accounts: MoneyAccount[], account: number, from: string, to: string) {
  let balance = accounts.reduce((s, a) => s + (!account || a.id === account ? a.opening_balance : 0), 0);
  const lines: BookLine[] = [];
  let opening = balance, into = 0, out = 0;
  for (const r of [...rows].reverse()) {
    if (r.date > to) break;
    if (account && r.account_id !== account && r.to_account_id !== account) continue;
    const [i, o] = moved(r, account);
    balance = r2(balance + i - o);
    if (r.date < from) { opening = balance; continue; }
    into += i; out += o;
    lines.push({ ...r, into: i, out: o, balance });
  }
  return { opening: r2(opening), lines, into: r2(into), out: r2(out), closing: r2(balance) };
}

/** From and to as asked, or the last 30 days; never later than today, and a year at most. */
export function dateSpan(from: unknown, to: unknown): { from: string; to: string } {
  const back = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) - n * 864e5).toISOString().slice(0, 10), today = todayISO();
  const b = isDate(to) && to <= today ? to : today, a = isDate(from) && from <= b ? from : back(b, 30);
  return { from: a < back(b, 366) ? back(b, 366) : a, to: b };
}
