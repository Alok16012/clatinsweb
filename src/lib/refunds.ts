import { accountFor } from './accounts';
import { byName } from './actor';
import { inr, invoiceTotals, keptOf, todayISO, type Invoice, type Refund } from './crm';
import { getRow, invoiceRow, listInvoices, logActivity, normalizeInvoice, StoreError, updateRow } from './crmStore';
import { isOption } from './listStore';
import { isDate } from './office';
import { editStudent, getStudent } from './studentStore';
import type { Student } from './students';

const text = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);
const money = (v: unknown) => Math.round((Number(v) || 0) * 100) / 100;

/** Refunds can also be given on a cancelled invoice: that is when they are usual. */
export async function changeRefunds(id: number, edit: (inv: Invoice) => Refund[], cancel = false): Promise<Invoice> {
  const raw = await getRow<Invoice>('invoices', id);
  if (!raw) throw new StoreError('Invoice not found', 404);
  const current = normalizeInvoice(raw);
  const row = invoiceRow({ ...current, refunds: edit(current), ...(cancel ? { status: 'cancelled' } : {}) }, current.number, current.payments);
  return normalizeInvoice(await updateRow<Invoice>('invoices', current.id, row));
}

/** How and when the money went back, checked. The amount and voucher come later. */
async function refundDetails(b: Record<string, unknown>): Promise<Omit<Refund, 'amount'>> {
  const date = text(b.date, 10) || todayISO(), mode = text(b.mode, 60);
  if (!isDate(date) || date > todayISO()) throw new StoreError('The refund date is not valid or is in the future', 400);
  if (!(await isOption('payment_modes', mode))) throw new StoreError('Choose how the money was given back', 400);
  return { date, mode, reference: text(b.reference, 120), reason: text(b.reason, 200), voucher: '', by: byName(), ...(await accountFor(mode)) };
}
const logRefund = (inv: Invoice, r: Refund, closed: boolean) => logActivity(inv.lead_id, 'Payment', `${inr(r.amount)} refunded by ${r.mode} (${r.voucher})${closed ? ', invoice cancelled' : ''}`);

/** Gives back all of the money received on this invoice (`full`), or a part. `close` also cancels what is still due. */
export async function giveRefund(id: number, b: Record<string, unknown>): Promise<Invoice> {
  const details = await refundDetails(b);
  const inv = await changeRefunds(id, (i) => {
    const left = keptOf(i), amount = b.full === true ? left : money(b.amount);
    if (!(left > 0)) throw new StoreError('There is no money left to refund on this invoice', 409);
    if (!(amount > 0)) throw new StoreError('Enter the amount to refund', 400);
    if (amount > left) throw new StoreError(`Only ${inr(left)} can be refunded on this invoice`, 400);
    return [...(i.refunds ?? []), { ...details, amount }];
  }, b.close === true);
  await logRefund(inv, inv.refunds!.at(-1)!, b.close === true);
  return inv;
}

/**
 * The student leaves: marked Left, money given back (`refund`: full | part | none) and unpaid invoices cancelled, in one go.
 * Only someone who may open invoices can do the money part; without it the invoices stay as they are.
 */
export async function cancelAdmission(id: number, b: Record<string, unknown>, billing: boolean): Promise<Student> {
  const before = await getStudent(id);
  if (!before) throw new StoreError('Student not found', 404);
  if (before.status !== 'active') throw new StoreError('Only a student who is studying can be cancelled', 409);
  const reason = text(b.reason, 200), left_on = text(b.left_on, 10);
  if (!reason) throw new StoreError('Write why the admission is cancelled', 400);
  if (!isDate(left_on) || left_on > todayISO()) throw new StoreError('The last day is not valid or is in the future', 400);

  // Everything is checked before anything is saved.
  const wantsRefund = b.refund === 'full' || b.refund === 'part', closes = b.cancel_dues === true;
  if ((wantsRefund || closes) && !billing) throw new StoreError('You do not have access to fees', 403);
  const bills = billing ? (await listInvoices()).filter((i) => i.student_id === id).sort((x, y) => y.id - x.id) : [];
  const kept = money(bills.reduce((s, i) => s + Math.max(0, keptOf(i)), 0));
  if (kept > 0 && !wantsRefund && b.refund !== 'none') throw new StoreError('Choose how much is given back', 400);
  const amount = b.refund === 'full' ? kept : money(b.amount);
  if (wantsRefund && !(kept > 0)) throw new StoreError('No fee is left to give back', 409);
  if (wantsRefund && !(amount > 0)) throw new StoreError('Enter the amount to refund', 400);
  if (wantsRefund && amount > kept) throw new StoreError(`Only ${inr(kept)} can be refunded`, 400);
  const details = wantsRefund ? await refundDetails(b) : null;

  // The student first: a second click then stops above instead of giving the money back twice.
  const student = await editStudent(id, { status: 'left', left_on, notes: [`Admission cancelled: ${reason}`, before.notes].filter(Boolean).join('\n') });
  await logActivity(before.lead_id, 'Status', `Admission cancelled: ${reason}`);
  try {
    let rest = wantsRefund ? amount : 0;
    for (const i of bills) {
      const part = Math.min(rest, Math.max(0, keptOf(i))), close = closes && i.status !== 'cancelled' && invoiceTotals(i).balance > 0;
      if (!(part > 0) && !close) continue;
      const saved = await changeRefunds(i.id, (now) => (part > 0 ? [...(now.refunds ?? []), { ...details!, amount: part }] : now.refunds ?? []), close);
      rest = money(rest - part);
      if (part > 0) await logRefund(saved, saved.refunds!.at(-1)!, close);
      else await logActivity(saved.lead_id, 'Invoice', `Invoice ${saved.number} cancelled: admission cancelled`);
    }
  } catch (e) {
    console.error('[cancel admission]', id, e);
    throw new StoreError('The admission is cancelled, but the fee part was not fully saved. Close this, then check Fees and Refunds on this page.', 500);
  }
  return student;
}
