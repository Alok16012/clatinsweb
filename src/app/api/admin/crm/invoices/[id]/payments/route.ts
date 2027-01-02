import { after } from 'next/server';
import { byName } from '@/lib/actor';
import { adminHandler, str } from '@/lib/apiHelpers';
import { syncBills } from '@/lib/appSync';
import { getRow, invoiceRow, leadPaid, logActivity, normalizeInvoice, settingsOrDefault, StoreError, updateRow } from '@/lib/crmStore';
import { studentFromLead } from '@/lib/studentStore';
import { isDate } from '@/lib/office';
import { accountFor } from '@/lib/accounts';
import { inr, lateFines, lateSum, spreadFine, todayISO, type Invoice, type InvoicePayment } from '@/lib/crm';

type Ctx = { params: Promise<{ id: string }> };

async function change(params: Ctx['params'], edit: (inv: Invoice) => InvoicePayment[]) {
  const raw = await getRow<Invoice>('invoices', Number((await params).id));
  if (!raw) throw new StoreError('Invoice not found', 404);
  const current = normalizeInvoice(raw);
  if (current.status === 'cancelled') throw new StoreError('This invoice is cancelled. Restore it to change payments.', 409);
  const row = invoiceRow({ ...current, payments: edit(current) }, current.number, current.payments);
  const saved = normalizeInvoice(await updateRow<Invoice>('invoices', current.id, row));
  after(() => syncBills(saved));
  return saved;
}

/** Record one payment; the server gives it a receipt number. */
export async function POST(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => {
    const b = await req.json();
    const money = (v: unknown) => Math.round((Number(v) || 0) * 100) / 100, fee = money(b.amount), fine = money(b.fine), amount = money(fee + fine), date = str(b.date) || todayISO();
    if (fee < 0 || fine < 0 || !(amount > 0)) throw new StoreError('Enter the amount received', 400);
    if (!isDate(date) || date > todayISO()) throw new StoreError('The payment date is not valid or is in the future', 400);
    const [account, rule] = await Promise.all([accountFor(str(b.mode)), settingsOrDefault()]);
    const inv = await change(params, (i) => {
      // `amount` is the fee; a late fine comes on top and is kept apart from it.
      const fines = lateFines(i, rule, date), most = money(fines.reduce((s, f) => s + f.fine, 0));
      if (fine > most) throw new StoreError(most ? `The late fine on that day is ${inr(most)}` : 'There is no late fine on that day', 400);
      return [...i.payments, { date, amount, mode: str(b.mode), reference: str(b.reference), by: byName(), ...account, ...(fine ? { late: spreadFine(fine, fines, date) } : {}) }];
    });
    const p = inv.payments[inv.payments.length - 1];
    await logActivity(inv.lead_id, 'Payment', `${inr(p.amount)} received by ${p.mode} (${p.receipt})${fine ? `, with ${inr(lateSum(p.late))} late fine` : ''}`);
    try { if (await leadPaid(inv.lead_id) && !inv.student_id) await studentFromLead(inv.lead_id!); } catch (e) { console.error('[crm] lead not marked converted:', e); }
    return { invoice: inv, receipt: p.receipt };
  });
}

/** Remove a payment entered by mistake: DELETE ?receipt=CLT-2026-0001-R1 */
export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => {
    const receipt = new URL(req.url).searchParams.get('receipt') ?? '';
    // Payments saved before receipts existed have none; they are addressed by position.
    const index = Number(new URL(req.url).searchParams.get('index') ?? -1);
    let removed: InvoicePayment | undefined;
    const inv = await change(params, (i) => {
      removed = receipt ? i.payments.find((p) => p.receipt === receipt) : i.payments[index];
      if (!removed) throw new StoreError('Payment not found', 404);
      return i.payments.filter((p) => p !== removed);
    });
    await logActivity(inv.lead_id, 'Payment', `Payment of ${inr(removed!.amount)} removed (${receipt || inv.number})`);
    return { invoice: inv };
  });
}
