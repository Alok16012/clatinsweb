import { adminHandler } from '@/lib/apiHelpers';
import { getRow, getSettings, insertNumbered, invoiceRow, logActivity, normalizeInvoice, normalizeQuotation, StoreError, updateRow } from '@/lib/crmStore';
import { inr, todayISO, type Invoice, type Quotation } from '@/lib/crm';

/** Turns a quotation into an invoice with the same customer, items and prices — once. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return adminHandler(req, async () => {
    const raw = await getRow<Quotation>('quotations', Number((await params).id));
    if (!raw) throw new StoreError('Quotation not found', 404);
    const q = normalizeQuotation(raw);
    if (q.invoice_id) return { invoice_id: q.invoice_id };
    if (q.status === 'rejected') throw new StoreError('This quotation was declined. Mark it accepted first.', 409);
    const s = await getSettings();
    const inv = normalizeInvoice(await insertNumbered<Invoice>('invoices', (number) => invoiceRow({
      ...q, status: '', payments: [], date: todayISO(), due_date: todayISO(s.invoice_due_days), terms: s.invoice_terms, quotation_id: q.id,
    }, number)));
    await updateRow('quotations', q.id, { status: 'converted', invoice_id: inv.id });
    await logActivity(q.lead_id, 'Invoice', `Invoice ${inv.number} for ${inr(inv.total)} created from quotation ${q.number}`);
    return { invoice_id: inv.id };
  });
}
