import { after } from 'next/server';
import { adminHandler } from '@/lib/apiHelpers';
import { syncBills } from '@/lib/appSync';
import { insertNumbered, invoiceRow, listInvoices, logActivity, normalizeInvoice } from '@/lib/crmStore';
import { inr, type Invoice } from '@/lib/crm';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return adminHandler(req, async () => ({ invoices: await listInvoices() }));
}

export async function POST(req: Request) {
  return adminHandler(req, async () => {
    const b = (await req.json()) as Partial<Invoice>;
    // Payments are recorded on the saved invoice, one at a time (see [id]/payments).
    const inv = normalizeInvoice(await insertNumbered<Invoice>('invoices', (number) => invoiceRow({ ...b, payments: [], refunds: [], waivers: [], status: '' }, number)));
    await logActivity(inv.lead_id, 'Invoice', `Invoice ${inv.number} created for ${inr(inv.total)}`);
    after(() => syncBills(inv));
    return { invoice: inv };
  });
}
