import { after } from 'next/server';
import { adminHandler } from '@/lib/apiHelpers';
import { syncBills } from '@/lib/appSync';
import { deleteRow, getRow, invoiceRow, logActivity, normalizeInvoice, StoreError, updateRow } from '@/lib/crmStore';
import { inr, type Invoice } from '@/lib/crm';

type Ctx = { params: Promise<{ id: string }> };

async function load(params: Ctx['params']) {
  const inv = await getRow<Invoice>('invoices', Number((await params).id));
  if (!inv) throw new StoreError('Invoice not found', 404);
  return normalizeInvoice(inv);
}

export async function GET(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => ({ invoice: await load(params) }));
}

export async function PATCH(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => {
    const current = await load(params);
    const b = (await req.json()) as Partial<Invoice>;
    // Payments never come from this form, so an old open tab can't wipe one out.
    const row = invoiceRow({ ...current, ...b, payments: current.payments, refunds: current.refunds, waivers: current.waivers, receipt_seq: (current as { receipt_seq?: number }).receipt_seq }, current.number, current.payments, !!current.installments?.length);
    const inv = normalizeInvoice(await updateRow<Invoice>('invoices', current.id, row));
    after(() => syncBills(current, inv));
    if (inv.status !== current.status && [inv.status, current.status].includes('cancelled')) {
      await logActivity(inv.lead_id, 'Invoice', `Invoice ${inv.number} ${inv.status === 'cancelled' ? 'cancelled' : 'restored'}`);
    }
    return { invoice: inv };
  });
}

export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async (who) => {
    const inv = await load(params);
    // An admin who was told what goes with it may delete an invoice with its payments.
    if (inv.payments.length && !(who.admin && new URL(req.url).searchParams.get('payments') === 'delete')) throw new StoreError(who.admin ? 'This invoice has payments. Open it to delete it together with them, or cancel it.' : 'This invoice has payments. Cancel it, or ask an admin to delete it.', 409);
    await deleteRow('invoices', inv.id);
    after(() => syncBills(inv));
    if (inv.quotation_id) await updateRow('quotations', inv.quotation_id, { status: 'accepted', invoice_id: null }).catch(() => {});
    await logActivity(inv.lead_id, 'Invoice', `Invoice ${inv.number} deleted${inv.payments.length ? ` with ${inr(inv.payments.reduce((s, p) => s + p.amount, 0))} of payments` : ''}`);
    return { success: true };
  });
}
