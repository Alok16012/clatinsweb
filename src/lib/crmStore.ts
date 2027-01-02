import { readJSON, writeJSON } from './dataStore';
import { isSupabaseConfigured, supabaseAdmin } from './supabase';
import { byName } from './actor';
import type { Activity, CrmLead, CrmSettings, Invoice, InvoiceItem, InvoicePayment, LateFine, Quotation, Refund, Waiver } from './crm';
import { isDate } from './office';
import { billTotals, cleanDiscounts, discountSum, DEFAULT_SETTINGS, invoiceTotals, inr, lateSum, QUOTE_STATUSES, refundedOf, todayISO } from './crm';

/**
 * Storage for CRM / LMS records.
 * Production: Supabase tables (see supabase/migrations/create_crm_lms.sql).
 * Local dev without Supabase env: JSON files in src/data/db.
 */
type Table = 'leads' | 'invoices' | 'quotations' | 'crm_activities' | 'lead_forms' | 'crm_roles' | 'lms_leads' | OfficeTable | StudentTable;
type OfficeTable = 'team_members' | 'staff_attendance' | 'money_accounts' | 'account_entries';
type StudentTable = 'student_batches' | 'offline_students' | 'student_attendance' | 'offline_tests' | 'test_marks';
const OFFICE_TABLES: string[] = ['team_members', 'staff_attendance', 'money_accounts', 'account_entries'] satisfies OfficeTable[];
const STUDENT_TABLES: string[] = ['student_batches', 'offline_students', 'student_attendance', 'offline_tests', 'test_marks'] satisfies StudentTable[];
const HAS_UPDATED_AT: Table[] = ['invoices', 'quotations', 'team_members', 'account_entries', 'offline_students'];
type Row = Record<string, unknown> & { id: number };

export class StoreError extends Error {
  constructor(message: string, public status = 500) { super(message); }
}

const missingHint = (table: Table | 'crm_settings', detail = '') =>
  `Database table/column missing — run supabase/migrations/${/\b(shifts?|pay_mode|day_rate|rate_online|rate_offline|classes|advance_cut)\b/.test(detail) || (table === 'offline_tests' && /\b(course|subject|start_time|end_time)\b/.test(detail)) ? 'create_shifts_tests_salary.sql' : table === 'crm_roles' || table === 'lms_leads' || detail.includes('role_id') ? 'create_roles_app_leads.sql' : table === 'lead_forms' || /takes_leads|\bdetails\b/.test(detail) ? 'create_lead_forms.sql' : STUDENT_TABLES.includes(table) || detail.includes('installments') ? 'create_offline_students.sql' : OFFICE_TABLES.includes(table) ? 'create_team_accounts.sql' : 'create_crm_lms.sql'} in the Supabase SQL editor (Admin → Setup shows it).`;

function wrap(error: { code?: string; message?: string } | null, table: Table | 'crm_settings') {
  if (!error) return;
  const missing = error.code === '42P01' || error.code === '42703' || error.code === 'PGRST204' || /schema cache|does not exist/i.test(error.message ?? '');
  throw new StoreError(missing ? missingHint(table, error.message) : error.message || 'Database error', missing ? 503 : error.code === '23505' ? 409 : 500);
}

const fileOf = (t: Table) => `${t}.json`;

/** `range` keeps only rows whose text column (such as a date) is between two values, both included. */
export async function listRows<T>(table: Table, range?: { column: string; from: string; to: string }): Promise<T[]> {
  if (isSupabaseConfigured()) {
    // Supabase returns at most 1000 rows per request, so read page by page.
    const PAGE = 1000;
    const all: T[] = [];
    for (let from = 0; ; from += PAGE) {
      let query = supabaseAdmin().from(table).select('*');
      if (range) query = query.gte(range.column, range.from).lte(range.column, range.to);
      const { data, error } = await query
        .order('created_at', { ascending: false }).order('id', { ascending: false }).range(from, from + PAGE - 1);
      wrap(error, table);
      all.push(...((data ?? []) as T[]));
      if ((data?.length ?? 0) < PAGE) return all;
    }
  }
  const rows = readJSON<Row[]>(fileOf(table), []).filter((r) => !range || (String(r[range.column]) >= range.from && String(r[range.column]) <= range.to));
  return rows.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))) as unknown as T[];
}

export async function getRow<T>(table: Table, id: number): Promise<T | null> {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabaseAdmin().from(table).select('*').eq('id', id).maybeSingle();
    wrap(error, table);
    return (data ?? null) as T | null;
  }
  return (readJSON<Row[]>(fileOf(table), []).find((r) => r.id === id) ?? null) as T | null;
}

export async function insertRow<T>(table: Table, row: Record<string, unknown>): Promise<T> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const { data, error } = await supabaseAdmin().from(table).insert(row).select('*').single();
    wrap(error, table);
    return data as T;
  }
  const rows = readJSON<Row[]>(fileOf(table), []);
  const id = rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
  const created = { ...row, id, created_at: now, updated_at: now } as Row;
  writeJSON(fileOf(table), [...rows, created]);
  return created as unknown as T;
}

export async function updateRow<T>(table: Table, id: number, patch: Record<string, unknown>): Promise<T> {
  const now = new Date().toISOString();
  const withTime = HAS_UPDATED_AT.includes(table) ? { ...patch, updated_at: now } : patch;
  if (isSupabaseConfigured()) {
    const { data, error } = await supabaseAdmin().from(table).update(withTime).eq('id', id).select('*').maybeSingle();
    wrap(error, table);
    if (!data) throw new StoreError('Not found', 404);
    return data as T;
  }
  const rows = readJSON<Row[]>(fileOf(table), []);
  const idx = rows.findIndex((r) => r.id === id);
  if (idx < 0) throw new StoreError('Not found', 404);
  rows[idx] = { ...rows[idx], ...withTime, id };
  writeJSON(fileOf(table), rows);
  return rows[idx] as unknown as T;
}

export async function deleteRow(table: Table, id: number): Promise<void> {
  if (isSupabaseConfigured()) {
    const { error } = await supabaseAdmin().from(table).delete().eq('id', id);
    wrap(error, table);
    return;
  }
  writeJSON(fileOf(table), readJSON<Row[]>(fileOf(table), []).filter((r) => r.id !== id));
}

/** Adds many rows at once. With `keys`, a row that has the same values there is replaced. */
export async function insertRows(table: Table, rows: Record<string, unknown>[], keys?: string[]): Promise<void> {
  if (!rows.length) return;
  if (isSupabaseConfigured()) {
    const t = supabaseAdmin().from(table);
    const { error } = keys ? await t.upsert(rows, { onConflict: keys.join(',') }) : await t.insert(rows);
    return wrap(error, table);
  }
  const old = readJSON<Row[]>(fileOf(table), []);
  const same = (a: Record<string, unknown>, b: Record<string, unknown>) => !!keys && keys.every((k) => a[k] === b[k]);
  let id = old.reduce((m, r) => Math.max(m, r.id), 0);
  writeJSON(fileOf(table), [...old.filter((o) => !rows.some((r) => same(o, r))), ...rows.map((r) => ({ ...r, id: ++id, created_at: new Date().toISOString() }))]);
}

/** The same change on every row whose `column` is one of `values`. */
export async function updateRows(table: Table, column: string, values: (string | number)[], change: Record<string, unknown>): Promise<void> {
  const patch = HAS_UPDATED_AT.includes(table) ? { ...change, updated_at: new Date().toISOString() } : change;
  if (isSupabaseConfigured()) {
    // In parts, because the list travels in the address of the request.
    for (let i = 0; i < values.length; i += 200) {
      const { error } = await supabaseAdmin().from(table).update(patch).in(column, values.slice(i, i + 200));
      wrap(error, table);
    }
    return;
  }
  writeJSON(fileOf(table), readJSON<Row[]>(fileOf(table), []).map((r) => (values.includes(r[column] as string | number) ? { ...r, ...patch } : r)));
}

/** Deletes the rows where `where` matches and `column` is one of `ids`. */
export async function deleteRows(table: Table, where: Record<string, string | number>, column: string, ids: number[]): Promise<void> {
  if (!ids.length) return;
  if (isSupabaseConfigured()) {
    for (let i = 0; i < ids.length; i += 200) {
      const { error } = await supabaseAdmin().from(table).delete().match(where).in(column, ids.slice(i, i + 200));
      wrap(error, table);
    }
    return;
  }
  writeJSON(fileOf(table), readJSON<Row[]>(fileOf(table), []).filter((r) => !(ids.includes(Number(r[column])) && Object.entries(where).every(([k, v]) => r[k] === v))));
}

/* ── Typed helpers ───────────────────────────────────────────────────────── */

export function normalizeLead(r: Record<string, unknown>): CrmLead {
  return {
    id: Number(r.id),
    created_at: String(r.created_at ?? r.timestamp ?? ''),
    name: String(r.name ?? ''),
    phone: String(r.phone ?? ''),
    email: String(r.email ?? ''),
    program: String(r.program ?? ''),
    exam: String(r.exam ?? ''),
    message: String(r.message ?? ''),
    source: String(r.source ?? 'contact'),
    status: String(r.status ?? 'new'),
    notes: String(r.notes ?? ''),
    follow_up: String(r.follow_up ?? ''),
    city: String(r.city ?? ''),
    assigned_to: String(r.assigned_to ?? ''),
    details: (r.details && typeof r.details === 'object' ? r.details : {}) as CrmLead['details'],
  };
}

export async function listLeads(): Promise<CrmLead[]> {
  return (await listRows<Record<string, unknown>>('leads')).map(normalizeLead);
}

/** Leads with this 10-digit number, however it was typed, newest first. */
export async function leadsByPhone(digits: string): Promise<CrmLead[]> {
  if (!/^\d{10}$/.test(digits)) return [];
  const same = (l: CrmLead) => l.phone.replace(/\D/g, '').slice(-10) === digits;
  if (!isSupabaseConfigured()) return (await listLeads()).filter(same);
  const { data, error } = await supabaseAdmin().from('leads').select('*').like('phone', `%${digits.split('').join('%')}`).order('created_at', { ascending: false }).limit(50);
  wrap(error, 'leads');
  return (data ?? []).map(normalizeLead).filter(same);
}

export async function listInvoices(): Promise<Invoice[]> {
  return (await listRows<Invoice>('invoices')).map(normalizeInvoice);
}

export async function listQuotations(): Promise<Quotation[]> {
  return (await listRows<Quotation>('quotations')).map(normalizeQuotation);
}

const text = (v: unknown) => String(v ?? '').trim();
const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };

const normalizeBill = (d: Partial<Invoice & Quotation>) => ({
  lead_id: d.lead_id ? Number(d.lead_id) : null,
  bill_guardian: d.bill_guardian ?? '', bill_state: d.bill_state ?? '', bill_gstin: d.bill_gstin ?? '', terms: d.terms ?? '',
  items: Array.isArray(d.items) ? d.items : [],
  discount: num(d.discount), tax_percent: num(d.tax_percent), total: num(d.total),
});

const cleanLate = (v: unknown): LateFine => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([d, n]) => isDate(d) && num(n) > 0).map(([d, n]) => [d, num(n)]));

export const normalizeInvoice = (i: Invoice): Invoice => {
  const stored = (Array.isArray(i.payments) ? i.payments : []) as (InvoicePayment & Partial<Refund> & { refund?: boolean; waiver?: boolean })[];
  const money = stored.filter((p) => !p.waiver);
  return {
    ...i, ...normalizeBill(i),
    quotation_id: i.quotation_id ? Number(i.quotation_id) : null,
    payments: money.filter((p) => !p.refund),
    refunds: i.refunds ?? money.filter((p) => p.refund).map((p) => ({ date: p.date, amount: num(p.amount), mode: p.mode, reference: p.reference ?? '', reason: p.reason ?? '', voucher: p.voucher ?? '', by: p.by, account_id: p.account_id })),
    waivers: i.waivers ?? (stored.filter((p) => p.waiver) as unknown as Waiver[]).map((w) => ({ id: w.id, date: w.date, reason: w.reason ?? '', by: w.by, late: cleanLate(w.late), ...(w.all ? { all: true } : {}) })),
    paid: num(i.paid),
    // Invoices for ₹0 were saved as unpaid before.
    status: i.status === 'unpaid' && num(i.total) === 0 ? 'paid' : i.status,
  };
};

export const normalizeQuotation = (q: Quotation): Quotation => ({
  ...q, ...normalizeBill(q), subject: q.subject ?? '', valid_until: q.valid_until ?? '',
  invoice_id: q.invoice_id ? Number(q.invoice_id) : null,
});

/** Fields shared by both documents, cleaned and checked. */
function billRow(body: Partial<Invoice & Quotation>) {
  const items: InvoiceItem[] = (body.items ?? [])
    .map((it) => ({ description: text(it.description), qty: num(it.qty), rate: num(it.rate), ...(text(it.sac) ? { sac: text(it.sac) } : {}) }))
    .filter((it) => it.description || it.rate);
  // The discount's parts are kept only while they add up to it.
  const off = cleanDiscounts(body.items?.find((it) => it.off)?.off);
  if (items[0] && off.length && discountSum(off) === num(body.discount)) items[0] = { ...items[0], off };
  const row = {
    date: text(body.date) || todayISO(),
    bill_name: text(body.bill_name), bill_phone: text(body.bill_phone), bill_email: text(body.bill_email), bill_address: text(body.bill_address),
    items, discount: num(body.discount), tax_percent: num(body.tax_percent), notes: text(body.notes),
    lead_id: body.lead_id ? Number(body.lead_id) : null,
    bill_guardian: text(body.bill_guardian), bill_state: text(body.bill_state), bill_gstin: text(body.bill_gstin).toUpperCase(), terms: text(body.terms),
  };
  if (!row.bill_name) throw new StoreError('Student / customer name is required', 400);
  if (!items.length) throw new StoreError('Add at least one item', 400);
  if (items.some((it) => !it.description)) throw new StoreError('Every item needs a description', 400);
  if (items.some((it) => it.qty <= 0 || it.rate < 0)) throw new StoreError('Quantity must be above 0 and the rate cannot be negative', 400);
  if (row.discount < 0) throw new StoreError('Discount cannot be negative', 400);
  if (row.tax_percent < 0 || row.tax_percent > 100) throw new StoreError('Tax must be between 0 and 100%', 400);
  if (row.discount > billTotals(row).subtotal) throw new StoreError('Discount cannot be more than the subtotal', 400);
  return row;
}

function installmentPlan(v: unknown, total: number) {
  const plan = (Array.isArray(v) ? v : []).map((p) => ({ date: text(p?.date), amount: Math.round(num(p?.amount) * 100) / 100 })).filter((p) => p.date || p.amount);
  if (!plan.length) return plan;
  if (plan.length > 24 || plan.some((p) => !isDate(p.date) || p.amount <= 0)) throw new StoreError('Every instalment needs a date and an amount', 400);
  const sum = Math.round(plan.reduce((s, p) => s + p.amount, 0) * 100) / 100;
  if (sum !== total) throw new StoreError(`The instalments add up to ${inr(sum)}, but the total is ${inr(total)}`, 400);
  return plan.sort((a, b) => a.date.localeCompare(b.date));
}

/** Builds the stored invoice: totals and status come from items + payments, never from the browser. */
export function invoiceRow(body: Partial<Invoice> & { receipt_seq?: number }, number: string, previous: InvoicePayment[] = [], clearPlan = false) {
  const bill = billRow(body);
  const cleaned = (body.payments ?? [])
    .map((p) => ({ date: text(p.date) || todayISO(), amount: num(p.amount), mode: text(p.mode) || 'Cash', reference: text(p.reference), receipt: text(p.receipt), ...(text(p.by) ? { by: text(p.by) } : {}), ...(Number(p.account_id) ? { account_id: Number(p.account_id) } : {}), ...(lateSum(cleanLate(p.late)) ? { late: cleanLate(p.late) } : {}) }))
    .filter((p) => p.amount !== 0);
  if (cleaned.some((p) => p.amount < 0)) throw new StoreError('A payment cannot be negative', 400);
  // Only receipt numbers this invoice already issued are kept; new payments get the next one.
  const seq = (r?: string) => Number(r?.match(/-RF?(\d+)$/)?.[1] ?? 0);
  const issued = new Set(previous.map((p) => p.receipt).filter(Boolean));
  let next = Math.max(0, ...previous.map((p) => seq(p.receipt)), ...(body.refunds ?? []).map((r) => seq(r.voucher)), num(body.receipt_seq));
  const payments: InvoicePayment[] = cleaned.map((p) => {
    if (p.receipt && issued.delete(p.receipt)) return p;
    return { ...p, receipt: `${number}-R${++next}` };
  });
  const t = invoiceTotals({ ...bill, payments, status: text(body.status) });
  if (t.balance < 0) throw new StoreError(`Payments (${inr(t.paid)}) are more than the invoice total (${inr(t.total)})`, 400);
  // Refund vouchers share the counter of the receipts: CLT-2026-0001-R1, -R2, -RF3.
  const refunds = (body.refunds ?? []).map((r) => ({ ...r, refund: true, voucher: r.voucher || `${number}-RF${++next}` }));
  const back = refundedOf({ refunds });
  if (back > Math.round(payments.reduce((s, p) => s + p.amount, 0) * 100) / 100) throw new StoreError(`${inr(back)} of this invoice was refunded, so at least that much must stay recorded as received`, 400);
  const plan = t.total > 0 ? installmentPlan(body.installments, t.total) : []; // nothing to pay, so no plan
  return {
    ...bill, payments: [...payments, ...refunds, ...(body.waivers ?? []).map((w) => ({ ...w, waiver: true }))], due_date: plan.at(-1)?.date ?? text(body.due_date), receipt_seq: next,
    // Left out when there is nothing to store, so databases without the column keep working.
    ...(plan.length || clearPlan ? { installments: plan } : {}),
    student_id: body.student_id ? Number(body.student_id) : null,
    quotation_id: body.quotation_id ? Number(body.quotation_id) : null,
    total: t.total, paid: t.paid, status: t.status,
  };
}

export function quotationRow(body: Partial<Quotation>) {
  const bill = billRow(body);
  const status = QUOTE_STATUSES.some((s) => s.value === body.status) && body.status !== 'expired' ? String(body.status) : 'draft';
  return { ...bill, status, subject: text(body.subject), valid_until: text(body.valid_until), invoice_id: body.invoice_id ? Number(body.invoice_id) : null, total: billTotals(bill).total };
}

/** Next number for the year, e.g. CLT-2026-0007 or QTN-2026-0003. */
async function nextNumber(table: 'invoices' | 'quotations'): Promise<string> {
  const prefix = `${table === 'invoices' ? 'CLT' : 'QTN'}-${todayISO().slice(0, 4)}-`;
  const max = (await listRows<{ number: string }>(table)).reduce((m, r) => {
    const n = r.number?.startsWith(prefix) ? Number(r.number.slice(prefix.length)) : 0;
    return Number.isFinite(n) ? Math.max(m, n) : m;
  }, 0);
  return prefix + String(max + 1).padStart(4, '0');
}

/** Saves a new document under the next free number, retrying if someone else took it first. */
export async function insertNumbered<T>(table: 'invoices' | 'quotations', build: (number: string) => Record<string, unknown>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const number = await nextNumber(table);
    try {
      return await insertRow<T>(table, { ...build(number), number });
    } catch (e) {
      if (attempt >= 4 || !(e instanceof Error) || !/duplicate|unique/i.test(e.message)) throw e;
    }
  }
}

/* ── Lead timeline ───────────────────────────────────────────────────────── */

/** The name is left out for the owner, so databases without the by_name column keep working. */
export const activityRow = (leadId: number, type: string, message: string) => ({ lead_id: leadId, type, text: message, ...(byName() ? { by_name: byName() } : {}) });

/** Adds to a lead's timeline. A failed log never undoes the action it describes. */
export async function logActivity(leadId: number | null | undefined, type: string, message: string): Promise<Activity | null> {
  if (!leadId) return null;
  try {
    return await insertRow<Activity>('crm_activities', activityRow(leadId, type, message));
  } catch (e) {
    console.error('[crm] could not log activity:', e);
    return null;
  }
}

/** A first payment or an admission means they joined: mark the lead converted. True if it was not already. */
export async function leadPaid(leadId: number | null, why = 'first payment received'): Promise<boolean> {
  if (!leadId) return false;
  const lead = await getRow<{ status: string }>('leads', leadId);
  if (!lead || lead.status === 'converted') return false;
  await updateRow('leads', leadId, { status: 'converted' });
  await logActivity(leadId, 'Status', `Converted automatically: ${why}`);
  return true;
}

/* ── Settings ────────────────────────────────────────────────────────────── */

/** Saved content under a name: 'main' = billing settings, 'lists' = changes to the dropdowns. */
const contentFile = (id: string) => (id === 'main' ? 'crm-settings.json' : `crm-${id}.json`);
export async function readContent<T>(id: string): Promise<T | null> {
  if (!isSupabaseConfigured()) return readJSON<T | null>(contentFile(id), null);
  const { data, error } = await supabaseAdmin().from('crm_settings').select('content').eq('id', id).maybeSingle();
  wrap(error, 'crm_settings');
  return (data?.content as T) ?? null;
}
export async function writeContent(id: string, content: unknown): Promise<void> {
  if (!isSupabaseConfigured()) { writeJSON(contentFile(id), content); return; }
  const { error } = await supabaseAdmin().from('crm_settings').upsert({ id, content, updated_at: new Date().toISOString() }, { onConflict: 'id' });
  wrap(error, 'crm_settings');
}

export async function getSettings(): Promise<CrmSettings> {
  return { ...DEFAULT_SETTINGS, ...(await readContent<Partial<CrmSettings>>('main')) };
}

/** Settings for printing: defaults rather than an error page if the table isn't there yet. */
export const settingsOrDefault = () => getSettings().catch(() => DEFAULT_SETTINGS);

export async function saveSettings(body: Record<string, unknown>): Promise<CrmSettings> {
  const next = { ...DEFAULT_SETTINGS } as Record<string, unknown>;
  for (const [k, d] of Object.entries(DEFAULT_SETTINGS)) {
    if (k in body) next[k] = typeof d === 'number' ? Math.max(0, num(body[k])) : text(body[k]);
  }
  next.gstin = String(next.gstin).toUpperCase(); next.pan = String(next.pan).toUpperCase(); next.ifsc = String(next.ifsc).toUpperCase();
  next.fine_per_day = Math.round(Number(next.fine_per_day)); next.fine_max = Math.round(Number(next.fine_max));
  if (next.fine_from && !isDate(String(next.fine_from))) throw new StoreError('The first day of the late fine is not a valid date', 400);
  // Switching it on must not charge people for the past, unless an earlier day is chosen.
  if (next.fine_per_day && !next.fine_from) next.fine_from = todayISO();
  if (!next.name) throw new StoreError('Institute name is required', 400);
  if (next.gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(String(next.gstin))) throw new StoreError('GSTIN should be 15 characters, like 10ABCDE1234F1Z5', 400);
  if (next.ifsc && !/^[A-Z]{4}0[A-Z\d]{6}$/.test(String(next.ifsc))) throw new StoreError('IFSC should be 11 characters, like SBIN0001234', 400);
  if (next.upi_id && !/^[\w.-]+@[\w.-]+$/.test(String(next.upi_id))) throw new StoreError('UPI ID should look like name@bank', 400);
  await writeContent('main', next);
  return next as CrmSettings;
}
