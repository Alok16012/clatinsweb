import { readJSON, writeJSON } from './dataStore';
import { isSupabaseConfigured, supabaseAdmin } from './supabase';
import type { CrmLead, Invoice, Student } from './crm';
import { invoiceTotals } from './crm';

/**
 * Storage for CRM / LMS records.
 * Production: Supabase tables (see supabase/migrations/create_crm_lms.sql).
 * Local dev without Supabase env: JSON files in src/data/db.
 */
type Table = 'leads' | 'students' | 'invoices';
type Row = Record<string, unknown> & { id: number };

export class StoreError extends Error {
  constructor(message: string, public status = 500) { super(message); }
}

const MISSING_HINT = 'Database table/column missing — run supabase/migrations/create_crm_lms.sql in the Supabase SQL editor (Admin → Setup shows it).';

function wrap(error: { code?: string; message?: string } | null) {
  if (!error) return;
  const missing = error.code === '42P01' || error.code === '42703' || error.code === 'PGRST204' || /schema cache|does not exist/i.test(error.message ?? '');
  throw new StoreError(missing ? MISSING_HINT : error.message || 'Database error', missing ? 503 : 500);
}

const fileOf = (t: Table) => `${t}.json`;

export async function listRows<T>(table: Table): Promise<T[]> {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabaseAdmin().from(table).select('*').order('created_at', { ascending: false });
    wrap(error);
    return (data ?? []) as T[];
  }
  const rows = readJSON<Row[]>(fileOf(table), []);
  return [...rows].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))) as unknown as T[];
}

export async function getRow<T>(table: Table, id: number): Promise<T | null> {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabaseAdmin().from(table).select('*').eq('id', id).maybeSingle();
    wrap(error);
    return (data ?? null) as T | null;
  }
  return (readJSON<Row[]>(fileOf(table), []).find((r) => r.id === id) ?? null) as T | null;
}

export async function insertRow<T>(table: Table, row: Record<string, unknown>): Promise<T> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const { data, error } = await supabaseAdmin().from(table).insert(row).select('*').single();
    wrap(error);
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
  const withTime = table === 'leads' ? patch : { ...patch, updated_at: now };
  if (isSupabaseConfigured()) {
    const { data, error } = await supabaseAdmin().from(table).update(withTime).eq('id', id).select('*').maybeSingle();
    wrap(error);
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
    wrap(error);
    return;
  }
  writeJSON(fileOf(table), readJSON<Row[]>(fileOf(table), []).filter((r) => r.id !== id));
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
  };
}

export async function listLeads(): Promise<CrmLead[]> {
  return (await listRows<Record<string, unknown>>('leads')).map(normalizeLead);
}

export async function listStudents(): Promise<Student[]> {
  return (await listRows<Student>('students')).map((s) => ({ ...s, fee_total: Number(s.fee_total) || 0 }));
}

export async function listInvoices(): Promise<Invoice[]> {
  return (await listRows<Invoice>('invoices')).map(normalizeInvoice);
}

export function normalizeInvoice(i: Invoice): Invoice {
  return {
    ...i,
    items: Array.isArray(i.items) ? i.items : [],
    payments: Array.isArray(i.payments) ? i.payments : [],
    discount: Number(i.discount) || 0,
    tax_percent: Number(i.tax_percent) || 0,
    total: Number(i.total) || 0,
    paid: Number(i.paid) || 0,
  };
}

/** Builds the stored invoice row: recomputes totals and status from items + payments. */
export function invoiceRow(body: Partial<Invoice>) {
  const items = (body.items ?? [])
    .map((it) => ({ description: String(it.description ?? '').trim(), qty: Number(it.qty) || 0, rate: Number(it.rate) || 0 }))
    .filter((it) => it.description || it.rate);
  const payments = (body.payments ?? [])
    .map((p) => ({ date: String(p.date ?? ''), amount: Number(p.amount) || 0, mode: String(p.mode ?? 'Cash'), reference: String(p.reference ?? '') }))
    .filter((p) => p.amount > 0);
  const base = {
    date: String(body.date ?? ''),
    due_date: String(body.due_date ?? ''),
    student_id: body.student_id ? Number(body.student_id) : null,
    bill_name: String(body.bill_name ?? '').trim(),
    bill_phone: String(body.bill_phone ?? '').trim(),
    bill_email: String(body.bill_email ?? '').trim(),
    bill_address: String(body.bill_address ?? '').trim(),
    items,
    discount: Number(body.discount) || 0,
    tax_percent: Number(body.tax_percent) || 0,
    payments,
    notes: String(body.notes ?? ''),
  };
  const t = invoiceTotals({ ...base, status: String(body.status ?? '') });
  return { ...base, total: t.total, paid: t.paid, status: t.status };
}

/** Next invoice number for the year, e.g. CLT-2026-0007. */
export async function nextInvoiceNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `CLT-${year}-`;
  const all = await listRows<{ number: string }>('invoices');
  const max = all.reduce((m, r) => {
    const n = r.number?.startsWith(prefix) ? Number(r.number.slice(prefix.length)) : 0;
    return Number.isFinite(n) ? Math.max(m, n) : m;
  }, 0);
  return prefix + String(max + 1).padStart(4, '0');
}
