import { adminHandler } from '@/lib/apiHelpers';
import { deleteRow, getRow, logActivity, normalizeQuotation, quotationRow, StoreError, updateRow } from '@/lib/crmStore';
import { QUOTE_STATUSES, statusMeta, type Quotation } from '@/lib/crm';

type Ctx = { params: Promise<{ id: string }> };

async function load(params: Ctx['params']) {
  const q = await getRow<Quotation>('quotations', Number((await params).id));
  if (!q) throw new StoreError('Quotation not found', 404);
  return normalizeQuotation(q);
}

export async function PATCH(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => {
    const current = await load(params);
    if (current.invoice_id) throw new StoreError('This quotation is already invoiced, so it can no longer be changed.', 409);
    const b = (await req.json()) as Partial<Quotation>;
    if (b.status === 'converted') throw new StoreError('Use “Convert to invoice”.', 400);
    const q = normalizeQuotation(await updateRow<Quotation>('quotations', current.id, quotationRow({ ...current, ...b, invoice_id: null })));
    if (q.status !== current.status) await logActivity(q.lead_id, 'Quotation', `Quotation ${q.number}: ${statusMeta(QUOTE_STATUSES, q.status).label}`);
    return { quotation: q };
  });
}

export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => {
    const q = await load(params);
    if (q.invoice_id) throw new StoreError('This quotation is linked to an invoice and must stay on record.', 409);
    await deleteRow('quotations', q.id);
    await logActivity(q.lead_id, 'Quotation', `Quotation ${q.number} deleted`);
    return { success: true };
  });
}
