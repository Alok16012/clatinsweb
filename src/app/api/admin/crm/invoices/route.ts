import { adminHandler } from '@/lib/apiHelpers';
import { insertRow, invoiceRow, listInvoices, nextInvoiceNumber, normalizeInvoice, StoreError } from '@/lib/crmStore';
import type { Invoice } from '@/lib/crm';
import { todayISO } from '@/lib/crm';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return adminHandler(req, async () => ({ invoices: await listInvoices() }));
}

export async function POST(req: Request) {
  return adminHandler(req, async () => {
    const b = (await req.json()) as Partial<Invoice>;
    const row = invoiceRow({ ...b, date: b.date || todayISO() });
    if (!row.bill_name) throw new StoreError('Bill-to name is required', 400);
    if (!row.items.length) throw new StoreError('Add at least one item', 400);
    // Retry once on a number collision (two invoices saved at the same moment).
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const created = await insertRow<Invoice>('invoices', { ...row, number: await nextInvoiceNumber() });
        return { invoice: normalizeInvoice(created) };
      } catch (e) {
        if (attempt === 1 || !(e instanceof Error) || !/duplicate|unique/i.test(e.message)) throw e;
      }
    }
  });
}
