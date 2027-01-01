import { accountFor } from './accounts';
import type { Session } from './access';
import type { AppLogin } from './appSync';
import { LMS_URL } from './lms';
import { can } from './access';
import { byName } from './actor';
import { cleanDiscounts, discountLines, discountName, discountSum, fmtDate, inr, invoiceTotals, priced, todayISO, withDiscounts, type Discount, type Invoice } from './crm';
import { studentBill } from './crmPage';
import { insertNumbered, invoiceRow, listInvoices, logActivity, normalizeInvoice, settingsOrDefault, StoreError } from './crmStore';
import { docPath } from './docLink';
import { isOption } from './listStore';
import { parentPhone, type Student } from './students';
import { listBatches } from './studentStore';

/** What the office sends to the family right after an admission. */
export type Welcome = { student: { id: number; name: string; roll: string }; phone: string; email: string; subject: string; message: string; path: string; invoice: string; problem: string; app: AppLogin | null };

/** Checked before the admission is saved, so a wrong fee never leaves half an admission behind. */
export async function admissionFee(who: Session, b: Record<string, unknown>) {
  const none = { fee: 0, off: [] as Discount[], paid: 0, mode: '', reference: '' };
  if (!can(who, 'billing')) return none;
  const n = (v: unknown, what: string) => { const x = Number(v || 0); if (!Number.isFinite(x) || x < 0) throw new StoreError(`${what} is not valid`, 400); return Math.round(x * 100) / 100; };
  const f = { fee: n(b.fee, 'The fee'), off: priced(cleanDiscounts(b.discounts), n(b.fee, 'The fee')), paid: n(b.paid_now, 'The amount paid'), mode: String(b.pay_mode ?? '').trim(), reference: String(b.pay_ref ?? '').trim().slice(0, 160) };
  const net = f.fee - discountSum(f.off);
  if (net < 0) throw new StoreError('The discounts are more than the course fee', 400);
  if (f.paid > net) throw new StoreError(`The amount paid is more than the fee${f.off.length ? ` after discount (${inr(net)})` : ''}`, 400);
  if (f.paid && !(f.mode && await isOption('payment_modes', f.mode))) throw new StoreError('Choose how the fee was paid', 400);
  return f;
}

/** Makes the fee invoice (once per student), the app login and the message that goes with them. The admission itself is already saved. */
export async function welcome(who: Session, student: Student, f: Awaited<ReturnType<typeof admissionFee>>, login: (s: Student) => Promise<AppLogin | null>): Promise<Welcome> {
  const s = await settingsOrDefault(), batch = (await listBatches().catch(() => [])).find((b) => b.id === student.batch_id)?.name ?? '';
  let inv: Invoice | undefined, problem = '';
  if (can(who, 'billing')) try {
    inv = (await listInvoices()).find((i) => i.student_id === student.id && i.status !== 'cancelled');
    if (inv && f.paid) problem = `Invoice ${inv.number} was already there. Record the ${inr(f.paid)} on it.`;
    if (!inv && f.fee > 0) {
      const bill = await studentBill(student, s.tax_percent, s.invoice_terms);
      const payments = f.paid ? [{ date: todayISO(), amount: f.paid, mode: f.mode, reference: f.reference, by: byName(), ...(await accountFor(f.mode)) }] : [];
      inv = normalizeInvoice(await insertNumbered<Invoice>('invoices', (number) => invoiceRow({ ...bill, ...withDiscounts([{ ...bill.items[0], rate: f.fee }], f.off), due_date: todayISO(s.invoice_due_days), student_id: student.id, payments, status: '' }, number)));
      await logActivity(inv.lead_id, 'Invoice', `Invoice ${inv.number} created for ${inr(inv.total)}${f.paid ? `, ${inr(f.paid)} received by ${f.mode}` : ''}`);
    }
  } catch (e) { console.error('[admission] invoice:', e); problem = `The admission is saved, but the invoice could not be made: ${(e as Error).message}`; }
  // After the invoice, so the app gets the instalments along with the login.
  const app = await login(student);
  const t = inv && invoiceTotals(inv), off = inv ? discountLines(inv) : [];
  const lines = [
    `Dear ${student.guardian_name || student.name}, welcome to ${s.name}! The admission of ${student.name} is confirmed.`, '',
    `Roll no.: ${student.roll}`, ...(batch ? [`Batch: ${batch}`] : []), `Joining date: ${fmtDate(student.joined)}`,
    ...(t && off.length ? [`Course fee: ${inr(t.subtotal)}`, ...off.map((l) => `${discountName(l)}: − ${inr(l.amount)}`)] : []),
    ...(t ? [`${off.length ? 'Fee to pay' : 'Fee'}: ${inr(t.total)}, paid ${inr(t.paid)}, balance ${inr(t.balance)}`] : []),
    ...(app?.ok ? [`Student app: ${LMS_URL} (log in with ${student.email}; a code comes to this email)`] : []),
    ...(s.phone ? [`For any help call ${s.phone}.`] : []), ...(inv ? ['', `Fee invoice ${inv.number}:`] : []),
  ];
  return {
    student: { id: student.id, name: student.name, roll: student.roll }, phone: parentPhone(student), email: student.email, subject: `Admission confirmed: ${student.name}`,
    message: lines.join('\n'), path: inv ? docPath('i', inv.id) : '', invoice: inv?.number ?? '', problem, app,
  };
}
