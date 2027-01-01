import { after } from 'next/server';
import { accountFor } from '@/lib/accounts';
import { byName } from '@/lib/actor';
import { adminHandler, str } from '@/lib/apiHelpers';
import { syncBills } from '@/lib/appSync';
import { inr, keptOf, todayISO, type Invoice, type Refund } from '@/lib/crm';
import { getRow, invoiceRow, logActivity, normalizeInvoice, StoreError, updateRow } from '@/lib/crmStore';
import { isOption } from '@/lib/listStore';
import { isDate } from '@/lib/office';

type Ctx = { params: Promise<{ id: string }> };

/** Refunds can also be given on a cancelled invoice: that is when they are usual. */
async function change(params: Ctx['params'], edit: (inv: Invoice) => Refund[], cancel = false) {
  const raw = await getRow<Invoice>('invoices', Number((await params).id));
  if (!raw) throw new StoreError('Invoice not found', 404);
  const current = normalizeInvoice(raw);
  const row = invoiceRow({ ...current, refunds: edit(current), ...(cancel ? { status: 'cancelled' } : {}) }, current.number, current.payments);
  const saved = normalizeInvoice(await updateRow<Invoice>('invoices', current.id, row));
  after(() => syncBills(saved));
  return saved;
}

/** Gives back all of the money received on this invoice (`full`), or a part. `close` also cancels what is still due. */
export async function POST(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => {
    const b = await req.json(), date = str(b.date) || todayISO(), mode = str(b.mode);
    if (!isDate(date) || date > todayISO()) throw new StoreError('The refund date is not valid or is in the future', 400);
    if (!(await isOption('payment_modes', mode))) throw new StoreError('Choose how the money was given back', 400);
    const account = await accountFor(mode);
    const inv = await change(params, (i) => {
      const left = keptOf(i), amount = b.full === true ? left : Math.round((Number(b.amount) || 0) * 100) / 100;
      if (!(left > 0)) throw new StoreError('There is no money left to refund on this invoice', 409);
      if (!(amount > 0)) throw new StoreError('Enter the amount to refund', 400);
      if (amount > left) throw new StoreError(`Only ${inr(left)} can be refunded on this invoice`, 400);
      return [...(i.refunds ?? []), { date, amount, mode, reference: str(b.reference).slice(0, 120), reason: str(b.reason).slice(0, 200), voucher: '', by: byName(), ...account }];
    }, b.close === true);
    const r = inv.refunds!.at(-1)!;
    await logActivity(inv.lead_id, 'Payment', `${inr(r.amount)} refunded by ${r.mode} (${r.voucher})${b.close === true ? ', invoice cancelled' : ''}`);
    return { invoice: inv, voucher: r.voucher };
  });
}

/** Removes a refund entered by mistake: DELETE ?voucher=… Only admins, as it puts money back into the book. */
export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async (who) => {
    if (!who.admin) throw new StoreError('Only an admin can remove a refund', 403);
    const voucher = new URL(req.url).searchParams.get('voucher') ?? '';
    const inv = await change(params, (i) => {
      if (!i.refunds?.some((r) => r.voucher === voucher)) throw new StoreError('Refund not found', 404);
      return i.refunds.filter((r) => r.voucher !== voucher);
    });
    await logActivity(inv.lead_id, 'Payment', `Refund ${voucher} removed`);
    return { invoice: inv };
  });
}
