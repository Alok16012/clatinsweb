import { adminHandler } from '@/lib/apiHelpers';
import { deleteRow, getRow, invoiceRow, normalizeInvoice, StoreError, updateRow } from '@/lib/crmStore';
import type { Invoice } from '@/lib/crm';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return adminHandler(req, async () => {
    const { id } = await params;
    const inv = await getRow<Invoice>('invoices', Number(id));
    if (!inv) throw new StoreError('Invoice not found', 404);
    return { invoice: normalizeInvoice(inv) };
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return adminHandler(req, async () => {
    const { id } = await params;
    const current = await getRow<Invoice>('invoices', Number(id));
    if (!current) throw new StoreError('Invoice not found', 404);
    const b = (await req.json()) as Partial<Invoice>;
    const row = invoiceRow({ ...normalizeInvoice(current), ...b });
    if (!row.bill_name) throw new StoreError('Bill-to name is required', 400);
    return { invoice: normalizeInvoice(await updateRow<Invoice>('invoices', Number(id), row)) };
  });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return adminHandler(req, async () => {
    const { id } = await params;
    await deleteRow('invoices', Number(id));
    return { success: true };
  });
}
