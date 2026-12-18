/**
 * Shared CRM / LMS types and pure helpers (safe for client and server).
 */

export const LEAD_STATUSES = [
  { value: 'new',        label: 'New',        color: '#0056D2', bg: '#E7EEFF' },
  { value: 'contacted',  label: 'Contacted',  color: '#A1450F', bg: '#FDF0DC' },
  { value: 'interested', label: 'Interested', color: '#7C3AED', bg: '#EDE9FE' },
  { value: 'converted',  label: 'Converted',  color: '#0F7A4E', bg: '#CAF4DE' },
  { value: 'lost',       label: 'Lost',       color: '#6B7280', bg: '#F3F4F6' },
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number]['value'];

export const STUDENT_STATUSES = [
  { value: 'active',    label: 'Active',    color: '#0F7A4E', bg: '#CAF4DE' },
  { value: 'on-hold',   label: 'On hold',   color: '#A1450F', bg: '#FDF0DC' },
  { value: 'completed', label: 'Completed', color: '#0056D2', bg: '#E7EEFF' },
  { value: 'dropped',   label: 'Dropped',   color: '#6B7280', bg: '#F3F4F6' },
] as const;

export const INVOICE_STATUSES = [
  { value: 'unpaid',    label: 'Unpaid',    color: '#B42318', bg: '#FEE4E2' },
  { value: 'partial',   label: 'Partially paid', color: '#A1450F', bg: '#FDF0DC' },
  { value: 'paid',      label: 'Paid',      color: '#0F7A4E', bg: '#CAF4DE' },
  { value: 'cancelled', label: 'Cancelled', color: '#6B7280', bg: '#F3F4F6' },
] as const;

export const PAYMENT_MODES = ['Cash', 'UPI', 'Card', 'Bank transfer', 'Cheque', 'Online gateway'] as const;

export type CrmLead = {
  id: number;
  created_at: string;
  name: string;
  phone: string;
  email: string;
  program: string;
  exam: string;
  message: string;
  source: string;
  status: string;
  notes: string;
  follow_up: string;
  city: string;
};

export type Student = {
  id: number;
  created_at: string;
  name: string;
  phone: string;
  email: string;
  guardian_name: string;
  guardian_phone: string;
  city: string;
  current_class: string;
  course_slug: string;
  batch_slug: string;
  batch_name: string;
  fee_total: number;
  joined_on: string;
  status: string;
  lead_id: number | null;
  notes: string;
};

export type InvoiceItem = { description: string; qty: number; rate: number };
export type InvoicePayment = { date: string; amount: number; mode: string; reference: string };

export type Invoice = {
  id: number;
  created_at: string;
  number: string;
  date: string;
  due_date: string;
  student_id: number | null;
  bill_name: string;
  bill_phone: string;
  bill_email: string;
  bill_address: string;
  items: InvoiceItem[];
  discount: number;
  tax_percent: number;
  total: number;
  paid: number;
  status: string;
  payments: InvoicePayment[];
  notes: string;
};

/** Institute details printed on invoices. Edit here to change the invoice header. */
export const INSTITUTE = {
  name: 'IEE CLATians',
  address: '2nd Floor, Bengali Palace, Boring Road, Patna, Bihar 800001',
  phone: '8507700177',
  email: '',
  gstin: '',
};

export function invoiceTotals(inv: Pick<Invoice, 'items' | 'discount' | 'tax_percent' | 'payments' | 'status'>) {
  const subtotal = (inv.items ?? []).reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.rate) || 0), 0);
  const discount = Math.min(Math.max(Number(inv.discount) || 0, 0), subtotal);
  const taxable = subtotal - discount;
  const tax = Math.round(taxable * (Number(inv.tax_percent) || 0)) / 100;
  const total = Math.round((taxable + tax) * 100) / 100;
  const paid = Math.round((inv.payments ?? []).reduce((s, p) => s + (Number(p.amount) || 0), 0) * 100) / 100;
  const balance = Math.round((total - paid) * 100) / 100;
  const status = inv.status === 'cancelled' ? 'cancelled' : paid <= 0 ? 'unpaid' : balance > 0 ? 'partial' : 'paid';
  return { subtotal, discount, tax, total, paid, balance, status };
}

export const inr = (n: number) =>
  '₹' + (Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

export const todayISO = () => new Date().toISOString().slice(0, 10);

export function fmtDate(v?: string) {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function statusMeta(list: readonly { value: string; label: string; color: string; bg: string }[], value: string) {
  return list.find((s) => s.value === value) ?? { value, label: value || '—', color: '#6B7280', bg: '#F3F4F6' };
}
