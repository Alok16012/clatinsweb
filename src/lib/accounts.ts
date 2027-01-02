import { teacherMembers } from './facultyTeam';
import { teacherClasses } from './lmsStudents';
import { isOption } from './listStore';
import { byName } from './actor';
import { inr, PAYMENT_MODES, todayISO } from './crm';
import { deleteRow, deleteRows, getRow, insertRow, insertRows, listInvoices, listRows, readContent, StoreError, updateRow, writeContent } from './crmStore';
import { ACCOUNT_KINDS, ADVANCE, advancesLeft, ENTRY_KINDS, isDate, isMonth, monthLabel, slipOf, type Attendance, type AttendanceStatus, type Entry, type MemberRow, type MoneyAccount, ATTENDANCE, type Slip } from './office';
import { listMembers, toMember } from './team';
import { isSupabaseConfigured } from './supabase';

const text = (v: unknown, max = 200) => String(v ?? '').trim().slice(0, max);
const money = (v: unknown) => Math.round((Number(v) || 0) * 100) / 100;

/* ── Cash and bank accounts ──────────────────────────────────────────────── */

const toAccount = (a: MoneyAccount): MoneyAccount => ({
  id: Number(a.id), name: a.name, kind: a.kind, opening_balance: Number(a.opening_balance) || 0, modes: Array.isArray(a.modes) ? a.modes : [], active: a.active !== false,
});

export async function listAccounts(): Promise<MoneyAccount[]> {
  let rows = await listRows<MoneyAccount>('money_accounts');
  // The migration adds these two on Supabase; local development starts with the same.
  if (!rows.length && !isSupabaseConfigured()) {
    await insertRow('money_accounts', { name: 'Cash', kind: 'Cash', opening_balance: 0, modes: ['Cash'], active: true });
    await insertRow('money_accounts', { name: 'Bank', kind: 'Bank', opening_balance: 0, modes: PAYMENT_MODES.filter((m) => m !== 'Cash'), active: true });
    rows = await listRows<MoneyAccount>('money_accounts');
  }
  return rows.map(toAccount).sort((a, b) => a.id - b.id);
}

/** The account that money of this mode goes into now. Kept with the payment, so the books do not change when modes are moved later. */
export async function accountFor(mode: string): Promise<{ account_id?: number }> {
  const a = (await listAccounts().catch(() => [])).find((x) => x.modes.includes(mode));
  return a ? { account_id: a.id } : {};
}

/** Fixes the account of payments and refunds already made: `to` gives the new account of one, or undefined to leave it. */
async function pinMoney(to: (p: { mode: string; account_id?: number }) => number | undefined) {
  for (const i of await listRows<{ id: number; payments: { mode: string; account_id?: number }[] }>('invoices')) {
    let changed = false;
    const payments = (Array.isArray(i.payments) ? i.payments : []).map((p) => { const id = to(p); if (!id || id === p.account_id) return p; changed = true; return { ...p, account_id: id }; });
    if (changed) await updateRow('invoices', i.id, { payments });
  }
}

export async function saveAccount(id: number | null, b: Record<string, unknown>): Promise<MoneyAccount> {
  const all = await listAccounts();
  if (id !== null && !all.some((a) => a.id === id)) throw new StoreError('Account not found', 404);
  const modes: string[] = [];
  for (const m of new Set((Array.isArray(b.modes) ? b.modes : []).map((x) => text(x, 80)))) if (await isOption('payment_modes', m)) modes.push(m);
  const row = {
    name: text(b.name, 60), kind: ACCOUNT_KINDS.find((k) => k === b.kind) ?? 'Bank', opening_balance: money(b.opening_balance),
    modes, active: b.active !== false,
  };
  const others = all.filter((a) => a.id !== id);
  if (!row.name) throw new StoreError('Account name is required', 400);
  if (others.some((a) => a.name.toLowerCase() === row.name.toLowerCase())) throw new StoreError('An account with this name already exists', 409);
  if (!row.active && row.modes.length) throw new StoreError('Fees still come into this account. Move those payment modes to another account first.', 400);
  // Fees already received stay in the account they came into, unless the office asks to move them too.
  const mine = all.find((a) => a.id === id), owner = (mode: string) => all.find((a) => a.modes.includes(mode))?.id;
  const taken = row.modes.filter((m) => owner(m) && owner(m) !== id), left = (mine?.modes ?? []).filter((m) => !row.modes.includes(m));
  if (taken.length || left.length) await pinMoney((p) => (p.account_id || !(taken.includes(p.mode) || left.includes(p.mode)) ? undefined : owner(p.mode)));
  // Each payment mode belongs to one account, so ticking it here takes it from the other.
  for (const a of others) {
    const keep = a.modes.filter((m) => !row.modes.includes(m));
    if (keep.length !== a.modes.length) await updateRow('money_accounts', a.id, { modes: keep });
  }
  const saved = toAccount(id === null ? await insertRow<MoneyAccount>('money_accounts', row) : await updateRow<MoneyAccount>('money_accounts', id, row));
  if (b.move_old === true && taken.length) await pinMoney((p) => (taken.includes(p.mode) && p.account_id === owner(p.mode) ? saved.id : undefined));
  return saved;
}

export async function deleteAccount(id: number): Promise<void> {
  const account = (await listAccounts()).find((a) => a.id === id);
  if (!account) throw new StoreError('Account not found', 404);
  if (account.modes.length) throw new StoreError('Fees come into this account. Move its payment modes to another account first.', 409);
  if ((await listEntries()).some((e) => e.account_id === id || e.to_account_id === id)) throw new StoreError('This account has entries. Mark it closed instead.', 409);
  if ((await listInvoices()).some((i) => [...i.payments, ...(i.refunds ?? [])].some((p) => p.account_id === id))) throw new StoreError('Fees were received in this account. Mark it closed instead.', 409);
  await deleteRow('money_accounts', id);
}

/* ── Income, expenses, transfers ─────────────────────────────────────────── */

const toEntry = (e: Entry): Entry => ({
  ...e, id: Number(e.id), amount: Number(e.amount) || 0, account_id: Number(e.account_id), to_account_id: e.to_account_id ? Number(e.to_account_id) : null,
  member_id: e.member_id ? Number(e.member_id) : null, salary_month: e.salary_month ?? '', advance_cut: Number(e.advance_cut) || 0, by_name: e.by_name ?? '', updated_by: e.updated_by ?? '',
});
export const listEntries = async (): Promise<Entry[]> => (await listRows<Entry>('account_entries')).map(toEntry);

/** The account book: every fee payment and entry, with the accounts they belong to. */
export async function loadBook() {
  const [accounts, entries, invoices] = await Promise.all([listAccounts(), listEntries(), listInvoices()]);
  return { accounts, entries, invoices };
}

async function entryRow(b: Record<string, unknown>, before?: Entry) {
  const kind = ENTRY_KINDS.find((k) => k.value === b.kind)?.value;
  const amount = money(b.amount), date = text(b.date) || todayISO();
  if (!kind) throw new StoreError('Choose income, expense or transfer', 400);
  // A salary can be 0 when an advance covered all of it.
  if (!(amount > 0) && !(amount === 0 && Number(b.advance_cut) > 0)) throw new StoreError('Enter an amount above 0', 400);
  if (!isDate(date)) throw new StoreError('Date is not valid', 400);
  if (date > todayISO()) throw new StoreError('The date cannot be in the future', 400);
  const accounts = await listAccounts();
  const usable = (id: number) => accounts.some((a) => a.id === id && (a.active || before?.account_id === id || before?.to_account_id === id));
  const account_id = Number(b.account_id), to_account_id = kind === 'transfer' ? Number(b.to_account_id) : null;
  if (!usable(account_id)) throw new StoreError('Choose the account', 400);
  if (to_account_id !== null && !usable(to_account_id)) throw new StoreError('Choose the account the money went to', 400);
  if (to_account_id === account_id) throw new StoreError('Choose two different accounts', 400);
  const category = kind === 'transfer' ? '' : text(b.category, 60);
  if (kind !== 'transfer' && !category) throw new StoreError('Choose a category', 400);
  return { date, kind, amount, account_id, to_account_id, category, party: text(b.party), reference: text(b.reference), note: text(b.note, 500) };
}

export async function addEntry(b: Record<string, unknown>): Promise<Entry> {
  if (b.category === ADVANCE) throw new StoreError('Give a salary advance under Salaries, so it is taken off the next salary', 400);
  return toEntry(await insertRow<Entry>('account_entries', { ...(await entryRow({ ...b, advance_cut: 0 })), member_id: null, salary_month: '', by_name: byName(), updated_by: '' }));
}

export async function editEntry(id: number, b: Record<string, unknown>): Promise<Entry> {
  const raw = await getRow<Entry>('account_entries', id);
  if (!raw) throw new StoreError('Entry not found', 404);
  const before = toEntry(raw);
  // A salary stays an expense for that person and month.
  const fixed = before.member_id || before.salary_month ? { kind: before.kind, category: before.category, party: before.party } : {};
  if (before.category === ADVANCE) await keepTaken(before, money(b.amount ?? before.amount));
  else if (b.category === ADVANCE) throw new StoreError('Give a salary advance under Salaries, so it is taken off the next salary', 400);
  return toEntry(await updateRow<Entry>('account_entries', id, { ...(await entryRow({ ...before, ...b, ...fixed, advance_cut: before.advance_cut }, before)), updated_by: byName() || 'Owner' }));
}

export async function removeEntry(id: number): Promise<void> {
  const raw = await getRow<Entry>('account_entries', id);
  if (!raw) throw new StoreError('Entry not found', 404);
  if (raw.category === ADVANCE) await keepTaken(toEntry(raw), 0);
  await deleteRow('account_entries', id);
}

/** An advance cannot become smaller than what later salaries already took back. */
async function keepTaken(e: Entry, amount: number) {
  if (!e.member_id || (advancesLeft(await listEntries()).get(e.member_id) ?? 0) - e.amount + amount >= 0) return;
  throw new StoreError(`Part of this advance was already taken off ${e.party}'s salary. Delete that salary first.`, 409);
}

/** Money given to someone before their salary. It comes off the next salary by itself. */
export async function giveAdvance(b: Record<string, unknown>): Promise<Entry> {
  const member = await getRow<MemberRow>('team_members', Number(b.member_id));
  if (!member) throw new StoreError('Choose the person', 400);
  const row = await entryRow({ date: b.date, amount: b.amount, account_id: b.account_id, reference: b.reference, kind: 'expense', category: ADVANCE, party: member.name, note: text(b.note, 500) });
  return toEntry(await insertRow<Entry>('account_entries', { ...row, member_id: member.id, salary_month: '', by_name: byName(), updated_by: '' }));
}

/** Records one salary payment. A second one for the same person and month is refused. */
export async function paySalary(b: Record<string, unknown>): Promise<Entry> {
  const member = await getRow<MemberRow>('team_members', Number(b.member_id));
  if (!member) throw new StoreError('Team member not found', 404);
  if (!isMonth(b.month) || b.month > todayISO().slice(0, 7)) throw new StoreError('Choose a month that has started', 400);
  const month = b.month;
  const entries = await listEntries(), paid = entries.find((e) => e.member_id === member.id && e.salary_month === month);
  const already = (e?: Entry) => new StoreError(`${member.name}'s salary for ${monthLabel(month)} is already paid${e ? ` (${inr(e.amount)})` : ''}`, 409);
  if (paid) throw already(paid);
  const extra = money(b.extra), less = money(b.less);
  if (extra < 0 || less < 0) throw new StoreError('Write the bonus and the deduction as plain amounts', 400);
  const slip: Slip = { ...slipOf(toMember(member), month, await listAttendance(`${month}-01`, `${month}-31`)), extra, extra_note: text(b.extra_note, 80), less, less_note: text(b.less_note, 80) };
  const gross = money(slip.due + extra - less), owed = Math.max(0, advancesLeft(entries).get(member.id) ?? 0);
  // Unless the office says how much, as much of the advance as the salary allows is taken back.
  const advance = b.advance === undefined || b.advance === '' ? Math.min(owed, Math.max(0, gross)) : money(b.advance);
  if (advance < 0 || advance > owed) throw new StoreError(`${member.name} has an advance of ${inr(owed)} left, so no more than that can be taken off`, 400);
  const amount = money(gross - advance);
  slip.advance = advance;
  if (amount < 0 || (!amount && !advance)) throw new StoreError('Nothing is left to pay after the deduction', 400);
  const row = await entryRow({ ...b, amount, advance_cut: advance, kind: 'expense', category: 'Salary', party: member.name, note: text(b.note) || `Salary for ${monthLabel(month)}` });
  try {
    const entry = toEntry(await insertRow<Entry>('account_entries', { ...row, ...(advance ? { advance_cut: advance } : {}), member_id: member.id, salary_month: month, by_name: byName(), updated_by: '' }));
    // The payment counts even if this fails; the slip is then worked out from attendance.
    await writeContent(`slip-${entry.id}`, slip).catch((e) => console.error('[salary] slip not kept:', e));
    return entry;
  } catch (e) {
    throw e instanceof StoreError && e.status === 409 ? already() : e;
  }
}

/** Everything a salary slip shows. The amount paid always comes from the accounts. */
export async function salarySlip(entryId: number): Promise<{ entry: Entry; slip: Slip; phone: string; account: string } | null> {
  const raw = Number.isInteger(entryId) ? await getRow<Entry>('account_entries', entryId) : null;
  if (!raw?.salary_month) return null;
  const entry = toEntry(raw), month = entry.salary_month;
  const [kept, member, records, accounts] = await Promise.all([readContent<Slip>(`slip-${entryId}`).catch(() => null), entry.member_id ? getRow<MemberRow>('team_members', entry.member_id) : null, listAttendance(`${month}-01`, `${month}-31`), listAccounts()]);
  if (!kept && !member) return null;
  return { entry, slip: kept ?? { ...slipOf(toMember(member!), month, records), advance: entry.advance_cut }, phone: member?.phone ?? '', account: accounts.find((a) => a.id === entry.account_id)?.kind ?? '' };
}

/* ── Staff attendance ────────────────────────────────────────────────────── */

/**
 * Everyone's marks. A teacher who took a live class counts as present that day
 * without being marked; whatever is marked by hand always comes first.
 */
export async function listAttendance(from: string, to: string): Promise<Attendance[]> {
  const [saved, classes, members] = await Promise.all([listRows<Attendance>('staff_attendance', { column: 'date', from, to }), teacherClasses(from, to), listMembers()]);
  const rows: Attendance[] = saved.map((a) => ({ member_id: Number(a.member_id), date: a.date, status: a.status, in_time: a.in_time ?? '', out_time: a.out_time ?? '', note: a.note ?? '', classes: Number(a.classes) || 0, online: 0 }));
  const taken = classes?.filter((c) => c.status === 'Taken') ?? [];
  if (!taken.length) return rows;
  const memberOf = await teacherMembers(members), marked = new Map(rows.map((r) => [`${r.member_id} ${r.date}`, r])), days = new Map<string, Attendance>();
  // Newest first, so the last one seen is the day's first class.
  for (const c of taken) {
    const id = memberOf(c.slug, c.teacher), key = `${id} ${c.date}`, day = days.get(key);
    if (id === null) continue;
    const byHand = marked.get(key);
    if (byHand) { byHand.online++; continue; }
    if (day) Object.assign(day, { online: day.online + 1, in_time: c.started || day.in_time, note: `${parseInt(day.note) + 1} live classes` });
    else days.set(key, { member_id: id, date: c.date, status: 'present', in_time: c.started, out_time: c.ended, note: '1 live class', classes: 0, online: 1 });
  }
  return [...rows, ...days.values()];
}

/** Saves one day. People sent with an empty status go back to "not marked". */
export async function saveAttendance(date: unknown, input: unknown): Promise<Attendance[]> {
  if (!isDate(date)) throw new StoreError('Date is not valid', 400);
  if (date > todayISO()) throw new StoreError('Attendance cannot be marked for a future date', 400);
  if (!Array.isArray(input) || input.length > 1000) throw new StoreError('Nothing to save', 400);
  const known = new Set((await listRows<MemberRow>('team_members')).map((m) => Number(m.id)));
  const time = (v: unknown) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(text(v)) ? text(v) : '');
  const marked = new Map<number, Record<string, unknown>>(), cleared = new Set<number>();
  for (const r of input as Record<string, unknown>[]) {
    const id = Number(r?.member_id);
    if (!known.has(id)) throw new StoreError('Team member not found', 404);
    const classes = Number(r.classes) || 0;
    if (!Number.isInteger(classes) || classes < 0 || classes > 20) throw new StoreError('Write the offline classes as a number up to 20', 400);
    if (!r.status && !classes) { cleared.add(id); continue; }
    // Someone who took classes was there.
    const status = ATTENDANCE.find((s) => s.value === (r.status || 'present'))?.value as AttendanceStatus | undefined;
    if (!status) throw new StoreError('Unknown attendance status', 400);
    marked.set(id, { member_id: id, date, status, in_time: time(r.in_time), out_time: time(r.out_time), note: text(r.note), classes, by_name: byName() });
  }
  // Only sent when used, so databases without the column keep working.
  const counts = [...marked.values()].some((r) => r.classes) || (await listRows<Attendance>('staff_attendance', { column: 'date', from: date, to: date })).some((r) => Number(r.classes));
  await insertRows('staff_attendance', [...marked.values()].map(({ classes, ...r }) => (counts ? { ...r, classes } : r)), ['member_id', 'date']);
  await deleteRows('staff_attendance', { date }, 'member_id', [...cleared]);
  return listAttendance(date, date);
}
