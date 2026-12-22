import { adminHandler } from '@/lib/apiHelpers';
import { insertNumbered, listQuotations, logActivity, normalizeQuotation, quotationRow } from '@/lib/crmStore';
import { inr, type Quotation } from '@/lib/crm';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return adminHandler(req, async () => ({ quotations: await listQuotations() }));
}

export async function POST(req: Request) {
  return adminHandler(req, async () => {
    const b = (await req.json()) as Partial<Quotation>;
    const q = normalizeQuotation(await insertNumbered<Quotation>('quotations', () => quotationRow({ ...b, status: 'draft', invoice_id: null })));
    await logActivity(q.lead_id, 'Quotation', `Quotation ${q.number} created for ${inr(q.total)}`);
    return { quotation: q };
  });
}
