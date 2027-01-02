/**
 * Shared CRM / LMS types and pure helpers (safe for client and server).
 */

/** The road from enquiry to admission. `converted` keeps its old name in the database. */
export const LEAD_STATUSES = [
  { value: 'new',            label: 'New',              color: '#0056D2', bg: '#E7EEFF', hint: 'Nobody has called yet' },
  { value: 'no_answer',      label: 'Not answering',    color: '#9A3412', bg: '#FFEDD5', hint: 'Called, but not picked up or switched off' },
  { value: 'contacted',      label: 'Contacted',        color: '#A1450F', bg: '#FDF0DC', hint: 'Talked once, not decided' },
  { value: 'interested',     label: 'Interested',       color: '#7C3AED', bg: '#EDE9FE', hint: 'Wants to know about batches and fees' },
  { value: 'visit',          label: 'Visit booked',     color: '#4338CA', bg: '#E0E7FF', hint: 'Will come to the centre for counselling' },
  { value: 'counselled',     label: 'Counselling done', color: '#0369A1', bg: '#E0F2FE', hint: 'Met the counsellor, fees explained' },
  { value: 'demo',           label: 'Demo class',       color: '#0E7490', bg: '#CFFAFE', hint: 'Demo class booked or attended' },
  { value: 'fee_pending',    label: 'Fee awaited',      color: '#854D0E', bg: '#FEF9C3', hint: 'Said yes, first fee not paid yet' },
  { value: 'converted',      label: 'Admission done',   color: '#0F7A4E', bg: '#CAF4DE', hint: 'Joined' },
  { value: 'next_session',   label: 'Next session',     color: '#6D28D9', bg: '#F3E8FF', hint: 'Will join later, such as a class 10 or 11 student' },
  { value: 'not_interested', label: 'Not interested',   color: '#B42318', bg: '#FEE4E2', hint: 'Said no' },
  { value: 'lost',           label: 'Lost',             color: '#6B7280', bg: '#F3F4F6', hint: 'Joined somewhere else or stopped replying' },
  { value: 'invalid',        label: 'Wrong number',     color: '#6B7280', bg: '#F3F4F6', hint: 'Number is wrong or fake' },
] as const;
/** Finished either way: no more follow-ups. */
export const isClosedLead = (status: string) => ['converted', 'not_interested', 'lost', 'invalid'].includes(status);
export const followUpDue = (l: Pick<CrmLead, 'follow_up' | 'status'>, today = todayISO()) => !!l.follow_up && l.follow_up <= today && !isClosedLead(l.status);

/** One tap after a call. `stage` is where the lead goes, if it is still in one of `from`. */
export const CALL_RESULTS = [
  { value: 'Talked',          stage: 'contacted', from: ['new', 'no_answer'] },
  { value: 'Not answering',   stage: 'no_answer', from: ['new'] },
  { value: 'Switched off',    stage: 'no_answer', from: ['new'] },
  { value: 'Not reachable',   stage: 'no_answer', from: ['new'] },
  { value: 'Busy, call later', stage: 'no_answer', from: ['new'] },
  { value: 'Wrong number',    stage: 'invalid',   from: ['new', 'no_answer'] },
] as const;
export const LEAD_CLASSES = ['Class 9', 'Class 10', 'Class 11', 'Class 12', '12th passed (dropper)', 'Graduate'] as const;
export const LEAD_MODES = ['Classroom (offline)', 'Online', 'Not decided'] as const;
export const LOST_REASONS = ['Fee is too high', 'Joined another institute', 'Too far from home', 'Timing does not suit', 'Chose another career', 'Parents did not agree', 'Stopped replying', 'Other'] as const;
/** Coaching details of a lead. `answers` are the extra questions of a lead form. */
export type LeadDetails = {
  guardian_name?: string; guardian_phone?: string; class?: string; school?: string; mode?: string; lost_reason?: string;
  /** What was agreed when they said yes. Checked by the office before the admission is final. */
  batch?: string; fee_agreed?: string; fee_paid?: string; pay_mode?: string; pay_ref?: string;
  form_id?: number; form?: string; answers?: Record<string, string>;
};
export type LeadStatus = (typeof LEAD_STATUSES)[number]['value'];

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
  assigned_to: string;
  details: LeadDetails;
};

export const QUOTE_STATUSES = [
  { value: 'draft',     label: 'Draft',     color: '#6B7280', bg: '#F3F4F6' },
  { value: 'sent',      label: 'Sent',      color: '#0056D2', bg: '#E7EEFF' },
  { value: 'accepted',  label: 'Accepted',  color: '#0F7A4E', bg: '#CAF4DE' },
  { value: 'rejected',  label: 'Declined',  color: '#B42318', bg: '#FEE4E2' },
  { value: 'expired',   label: 'Expired',   color: '#A1450F', bg: '#FDF0DC' },
  { value: 'converted', label: 'Invoiced',  color: '#7C3AED', bg: '#EDE9FE' },
] as const;

export const LEAD_SOURCES: Record<string, string> = {
  contact: 'Contact form', admission: 'Admission form', 'clat-navigator': 'CLAT Navigator',
  'walk-in': 'Walk-in', phone: 'Phone call', referral: 'Referral', whatsapp: 'WhatsApp', social: 'Social media',
  form: 'Lead form', 'meta-ads': 'Facebook / Instagram ad', 'google-ads': 'Google ad', 'school-visit': 'School visit / seminar', banner: 'Banner / newspaper', justdial: 'JustDial / Sulekha', list: 'Old list / Excel',
  app: 'App / LMS enquiry', 'app-signup': 'App sign-up',
};

/** One entry in a lead's timeline. */
export type Activity = { id: number; created_at: string; lead_id: number; type: string; text: string; by_name?: string };
export const ACTIVITY_TYPES = ['Call', 'WhatsApp', 'Meeting', 'Email', 'Note'] as const;

/** One reason for a lower fee. With `percent`, the amount follows the fee. */
export type Discount = { label: string; amount: number; percent?: number };
export const DISCOUNTS = ['Course discount', 'Scholarship', 'Additional discount'];
/** `off` is kept on the first item only: how the bill's discount is made up. */
export type InvoiceItem = { description: string; qty: number; rate: number; sac?: string; off?: Discount[] };
/** `receipt` is given once by the server and never reused, so printed receipts stay valid. */
export type InvoicePayment = { date: string; amount: number; mode: string; reference: string; receipt?: string; by?: string; account_id?: number; late?: LateFine };
/** A late fine, by the due date it was charged for. Part of a payment's amount, but never of the fee. */
export type LateFine = Record<string, number>;
/** A late fine let go. Stored with the payments, like refunds. `all`: this invoice gets no late fine any more. */
export type Waiver = { id: string; date: string; reason: string; by?: string; late: LateFine; all?: boolean };
/** Money given back on an invoice. Stored in the same column as the payments, marked `refund`, and split off by normalizeInvoice. */
export type Refund = { date: string; amount: number; mode: string; reference: string; reason: string; voucher: string; by?: string; account_id?: number };

/** One part of the fee and the day it is due. */
export type Installment = { date: string; amount: number };

/** What an invoice and a quotation have in common. */
type BillDoc = {
  id: number;
  created_at: string;
  number: string;
  date: string;
  lead_id: number | null;
  bill_name: string;
  bill_guardian: string;
  bill_phone: string;
  bill_email: string;
  bill_address: string;
  bill_state: string;
  bill_gstin: string;
  items: InvoiceItem[];
  discount: number;
  tax_percent: number;
  total: number;
  status: string;
  notes: string;
  terms: string;
};

export type Invoice = BillDoc & {
  due_date: string;
  student_id: number | null;
  quotation_id: number | null;
  paid: number;
  payments: InvoicePayment[];
  refunds?: Refund[];
  waivers?: Waiver[];
  /** Not there on databases older than create_offline_students.sql. */
  installments?: Installment[];
};

export type Quotation = BillDoc & {
  valid_until: string;
  subject: string;
  invoice_id: number | null;
};

/** Institute details printed on every document (Admin → CRM → Settings). */
export type CrmSettings = {
  name: string; address: string; state: string; phone: string; email: string; website: string;
  gstin: string; pan: string; sac: string; tax_percent: number;
  account_name: string; bank_name: string; account_number: string; ifsc: string; upi_id: string;
  signatory: string; quote_valid_days: number; invoice_due_days: number;
  invoice_terms: string; quote_terms: string;
  /** Late fine: ₹ a day for each late instalment (0 = off), the most for one instalment (0 = no limit), and the first day that counts. */
  fine_per_day: number; fine_max: number; fine_from: string;
};

export const DEFAULT_SETTINGS: CrmSettings = {
  name: 'IEE CLATians',
  address: '2nd Floor, Gangotri Palace, Boring Road, Patna, Bihar 800001',
  state: 'Bihar', phone: '8507700177', email: '', website: 'clatians.com',
  gstin: '', pan: '', sac: '999293', tax_percent: 0,
  account_name: '', bank_name: '', account_number: '', ifsc: '', upi_id: '',
  signatory: '', quote_valid_days: 15, invoice_due_days: 7,
  fine_per_day: 0, fine_max: 0, fine_from: '',
  invoice_terms: '1. Please quote the invoice number with every payment.\n2. Keep the receipt issued for each payment.\n3. Subject to Patna jurisdiction.',
  quote_terms: '1. Fees are valid until the date shown above.\n2. A seat is confirmed only after the first payment is received.\n3. Batch timing and start date may change; enrolled students are informed in advance.',
};

export const INDIAN_STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'];

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Subtotal, discount, tax and total — the same sums for quotations and invoices. */
export function billTotals(d: Pick<BillDoc, 'items' | 'discount' | 'tax_percent'>) {
  const subtotal = r2((d.items ?? []).reduce((s, it) => s + r2((Number(it.qty) || 0) * (Number(it.rate) || 0)), 0));
  const discount = r2(Math.min(Math.max(Number(d.discount) || 0, 0), subtotal));
  const taxable = r2(subtotal - discount);
  const tax = r2((taxable * Math.max(Number(d.tax_percent) || 0, 0)) / 100);
  return { subtotal, discount, taxable, tax, total: r2(taxable + tax) };
}

/** Percent discounts worked out again for this fee. */
export const priced = (lines: Discount[], base: number): Discount[] => lines.map((l) => (l.percent === undefined ? l : { ...l, amount: r2((base * l.percent) / 100) }));
export const discountSum = (lines: Discount[]) => r2(lines.reduce((s, l) => s + l.amount, 0));
/** The discounts of a bill, one by one. Older bills have a single amount. */
export function discountLines(d: Pick<BillDoc, 'items' | 'discount'>): Discount[] {
  const off = d.items?.[0]?.off ?? [];
  if (off.length && discountSum(off) === r2(d.discount)) return off;
  return d.discount > 0 ? [{ label: 'Discount / scholarship', amount: d.discount }] : [];
}
export const discountName = (l: Discount) => (l.percent ? `${l.label} (${l.percent}%)` : l.label);
/** Items and discount that belong together, with percentages worked out for these items. */
export function withDiscounts(items: InvoiceItem[], lines: Discount[]): Pick<BillDoc, 'items' | 'discount'> {
  const off = priced(lines, billTotals({ items, discount: 0, tax_percent: 0 }).subtotal);
  return { items: items.map(({ off: _, ...it }, i) => (i === 0 && off.length ? { ...it, off } : it)), discount: discountSum(off) };
}
/** Discounts sent by a browser: known shape only, empty ones dropped. */
export function cleanDiscounts(v: unknown): Discount[] {
  return (Array.isArray(v) ? v : []).slice(0, 10).flatMap((l) => {
    const label = String(l?.label ?? '').trim().slice(0, 60), amount = r2(Number(l?.amount) || 0), percent = Number(l?.percent) || 0;
    return label && (amount > 0 || percent > 0) ? [{ label, amount, ...(percent > 0 ? { percent } : {}) }] : [];
  });
}

/** GST split: same state → CGST + SGST, another state → IGST. */
export function taxLines(tax: number, percent: number, billState: string, homeState: string): { label: string; amount: number }[] {
  if (tax <= 0) return [];
  if (billState && homeState && billState !== homeState) return [{ label: `IGST @ ${percent}%`, amount: tax }];
  const half = r2(tax / 2);
  return [{ label: `CGST @ ${percent / 2}%`, amount: half }, { label: `SGST @ ${percent / 2}%`, amount: r2(tax - half) }];
}

export const lateSum = (late?: LateFine) => r2(Object.values(late ?? {}).reduce((s, n) => s + n, 0));

/** `paid` is the fee only, without late fines. Nothing left to pay counts as paid, also when a scholarship covers the whole fee. */
export function invoiceTotals(inv: Pick<Invoice, 'items' | 'discount' | 'tax_percent' | 'payments' | 'status'>) {
  const t = billTotals(inv);
  const paid = r2((inv.payments ?? []).reduce((s, p) => s + (Number(p.amount) || 0) - lateSum(p.late), 0));
  const balance = r2(t.total - paid);
  const status = inv.status === 'cancelled' ? 'cancelled' : balance <= 0 && (t.total > 0 || (inv.items ?? []).some((it) => it.description)) ? 'paid' : paid > 0 ? 'partial' : 'unpaid';
  return { ...t, paid, balance, status };
}

/** Refunds do not change what was paid or what is still due; they are counted on their own. */
export const refundedOf = (inv: Pick<Invoice, 'refunds'>) => r2((inv.refunds ?? []).reduce((s, x) => s + x.amount, 0));
/** What is left of the money received: the most that can still be given back. */
export const keptOf = (inv: Pick<Invoice, 'payments' | 'refunds'>) => r2(inv.payments.reduce((s, p) => s + (Number(p.amount) || 0), 0) - refundedOf(inv));

/** A sent quotation past its date shows as expired without anyone editing it. */
export const quoteStatus = (q: Pick<Quotation, 'status' | 'valid_until'>) =>
  ['draft', 'sent'].includes(q.status) && q.valid_until && q.valid_until < todayISO() ? 'expired' : q.status;

type Payable = Pick<Invoice, 'items' | 'discount' | 'tax_percent' | 'payments' | 'status' | 'due_date' | 'installments'>;

/** What is still to be paid and when. Payments fill the earliest instalment first. */
export function feeDues(inv: Payable): Installment[] {
  const t = invoiceTotals(inv);
  if (t.status === 'cancelled' || t.balance <= 0) return [];
  const plan = inv.installments?.length ? [...inv.installments].sort((a, b) => a.date.localeCompare(b.date)) : [{ date: inv.due_date, amount: t.total }];
  let paid = t.paid;
  return plan.flatMap((p) => {
    const covered = Math.min(paid, p.amount);
    paid = r2(paid - covered);
    const amount = r2(p.amount - covered);
    return amount > 0 ? [{ date: p.date, amount }] : [];
  });
}
/** The part whose date has passed. */
export const overdueAmount = (inv: Payable) => r2(feeDues(inv).reduce((s, d) => s + (d.date && d.date < todayISO() ? d.amount : 0), 0));
export const isOverdue = (inv: Payable) => overdueAmount(inv) > 0;

export type FineRule = Pick<CrmSettings, 'fine_per_day' | 'fine_max' | 'fine_from'>;
type Fined = Payable & Pick<Invoice, 'waivers'>;
const shiftISO = (date: string, days: number) => new Date(Date.parse(date) + days * 864e5).toISOString().slice(0, 10);
/** The day after which a fee due on `due` starts to cost a fine. */
const fineStart = (due: string, rule: FineRule) => (rule.fine_from && rule.fine_from > due ? shiftISO(rule.fine_from, -1) : due);

/** How the fine of each unpaid due date is worked out; `less` was already paid or waived. Empty when there is no fine. */
export function fineTerms(inv: Fined, rule: FineRule): { date: string; start: string; less: number }[] {
  if (!(rule.fine_per_day > 0) || inv.waivers?.some((w) => w.all)) return [];
  const less = (date: string) => r2([...(inv.payments ?? []), ...(inv.waivers ?? [])].reduce((s, x) => s + (x.late?.[date] ?? 0), 0));
  return [...new Set(feeDues(inv).map((d) => d.date).filter(Boolean))].map((date) => ({ date, start: fineStart(date, rule), less: less(date) }));
}
/** The late fine on a day, for each late due date. It grows by itself every day until the fee is paid. The app sums the same way. */
export function lateFines(inv: Fined, rule: FineRule, on = todayISO()): { date: string; days: number; fine: number; less: number }[] {
  return fineTerms(inv, rule).flatMap(({ date, start, less }) => {
    const days = Math.round((Date.parse(on) - Date.parse(start)) / 864e5);
    const fine = r2(Math.min(rule.fine_per_day * days, rule.fine_max || Infinity) - less);
    return days > 0 && fine > 0 ? [{ date, days, fine, less }] : [];
  });
}
export const lateFine = (inv: Fined, rule: FineRule, on?: string) => r2(lateFines(inv, rule, on).reduce((s, f) => s + f.fine, 0));
/** Puts an amount on the oldest fines first. Anything more stays on the oldest one. */
export function spreadFine(amount: number, fines: { date: string; fine: number }[], otherwise: string): LateFine {
  const late: LateFine = {};
  let left = amount;
  for (const f of fines) { const n = Math.min(left, f.fine); if (n > 0) late[f.date] = r2(n); left = r2(left - n); }
  const first = fines[0]?.date ?? otherwise;
  if (left > 0) late[first] = r2((late[first] ?? 0) + left);
  return late;
}

/** Splits a total into monthly parts; the last one takes the rounding. */
export function splitFee(total: number, parts: number, first: string): Installment[] {
  const n = Math.min(Math.max(Math.floor(parts) || 1, 1), 24), each = Math.floor(total / n);
  const [y, m, d] = first.split('-').map(Number);
  return Array.from({ length: n }, (_, i) => {
    const lastDay = new Date(Date.UTC(y, m + i, 0)).getUTCDate();
    return { date: new Date(Date.UTC(y, m - 1 + i, Math.min(d, lastDay))).toISOString().slice(0, 10), amount: i === n - 1 ? r2(total - each * (n - 1)) : each };
  });
}

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function words(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim();
  for (const [size, name] of [[1e7, 'Crore'], [1e5, 'Lakh'], [1000, 'Thousand'], [100, 'Hundred']] as const) {
    if (n >= size) return `${words(Math.floor(n / size))} ${name} ${words(n % size)}`.trim();
  }
  return '';
}
/** 118000.5 → "Rupees One Lakh Eighteen Thousand and Fifty Paise Only" */
export function amountInWords(amount: number): string {
  const paise = Math.round((Number(amount) || 0) * 100);
  const rupees = Math.floor(paise / 100), p = paise % 100;
  return `Rupees ${words(rupees) || 'Zero'}${p ? ` and ${words(p)} Paise` : ''} Only`;
}

/** WhatsApp chat link; numbers without a country code are Indian. */
export function waLink(phone: string, text = '') {
  const d = phone.replace(/\D/g, '').replace(/^0+/, '');
  return `https://wa.me/${d.length === 10 ? `91${d}` : d}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export const inr = (n: number) =>
  '₹' + (Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

/** Calendar day in India, YYYY-MM-DD (the server runs on UTC). */
export const todayISO = (addDays = 0) => new Date(Date.now() + 5.5 * 3600e3 + addDays * 864e5).toISOString().slice(0, 10);

export function fmtDate(v?: string) {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
}

export function statusMeta(list: readonly { value: string; label: string; color: string; bg: string }[], value: string) {
  return list.find((s) => s.value === value) ?? { value, label: value || '—', color: '#6B7280', bg: '#F3F4F6' };
}
