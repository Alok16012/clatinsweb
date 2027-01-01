import { after } from 'next/server';
import { adminHandler } from '@/lib/apiHelpers';
import { syncBills } from '@/lib/appSync';
import { deleteRow, getRow, invoiceRow, logActivity, normalizeInvoice, StoreError, updateRow } from '@/lib/crmStore';
import type { Invoice } from '@/lib/crm';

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
    const row = invoiceRow({ ...current, ...b, payments: current.payments, refunds: current.refunds, receipt_seq: (current as { receipt_seq?: number }).receipt_seq }, current.number, current.payments, !!current.installments?.length);
    const inv = normalizeInvoice(await updateRow<Invoice>('invoices', current.id, row));
    after(() => syncBills(current, inv));
    if (inv.status !== current.status && [inv.status, current.status].includes('cancelled')) {
      await logActivity(inv.lead_id, 'Invoice', `Invoice ${inv.number} ${inv.status === 'cancelled' ? 'cancelled' : 'restored'}`);
    }
    return { invoice: inv };
  });
}

export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => {
    const inv = await load(params);
    if (inv.payments.length) throw new StoreError('This invoice has payments, so it must stay on record. Cancel it instead.', 409);
    await deleteRow('invoices', inv.id);
    after(() => syncBills(inv));
    if (inv.quotation_id) await updateRow('quotations', inv.quotation_id, { status: 'accepted', invoice_id: null }).catch(() => {});
    await logActivity(inv.lead_id, 'Invoice', `Invoice ${inv.number} deleted`);
    return { success: true };
  });
}
