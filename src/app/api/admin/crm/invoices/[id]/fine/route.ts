import { randomUUID } from 'node:crypto';
import { after } from 'next/server';
import { byName } from '@/lib/actor';
import { adminHandler, str } from '@/lib/apiHelpers';
import { syncBills } from '@/lib/appSync';
import { getRow, invoiceRow, logActivity, normalizeInvoice, settingsOrDefault, StoreError, updateRow } from '@/lib/crmStore';
import { inr, lateFines, lateSum, todayISO, type Invoice, type Waiver } from '@/lib/crm';

type Ctx = { params: Promise<{ id: string }> };

async function change(params: Ctx['params'], edit: (inv: Invoice) => Waiver[]) {
  const raw = await getRow<Invoice>('invoices', Number((await params).id));
  if (!raw) throw new StoreError('Invoice not found', 404);
  const current = normalizeInvoice(raw);
  if (current.status === 'cancelled') throw new StoreError('This invoice is cancelled', 409);
  const saved = normalizeInvoice(await updateRow<Invoice>('invoices', current.id, invoiceRow({ ...current, waivers: edit(current) }, current.number, current.payments)));
  after(() => syncBills(saved));
  return saved;
}

/** Let go of the late fine so far. With `all`, this invoice gets no late fine any more. */
export async function POST(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => {
    const b = await req.json(), rule = await settingsOrDefault(), all = b.all === true;
    let w!: Waiver;
    const invoice = await change(params, (i) => {
      const fines = lateFines(i, rule);
      if (i.waivers?.some((x) => x.all)) throw new StoreError('This invoice already has no late fine', 409);
      if (!fines.length && !all) throw new StoreError('There is no late fine to waive', 409);
      w = { id: randomUUID().slice(0, 8), date: todayISO(), reason: str(b.reason).slice(0, 200), by: byName(), late: Object.fromEntries(fines.map((f) => [f.date, f.fine])), ...(all ? { all } : {}) };
      return [...(i.waivers ?? []), w];
    });
    await logActivity(invoice.lead_id, 'Payment', `Late fine of ${inr(lateSum(w.late))} waived on ${invoice.number}${all ? ', and none from now on' : ''}${w.reason ? `: ${w.reason}` : ''}`);
    return { invoice };
  });
}

/** Charge a waived fine again: DELETE ?waiver=ab12cd34 */
export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => {
    const id = new URL(req.url).searchParams.get('waiver');
    const invoice = await change(params, (i) => {
      if (!i.waivers?.some((w) => w.id === id)) throw new StoreError('Not found', 404);
      return i.waivers.filter((w) => w.id !== id);
    });
    await logActivity(invoice.lead_id, 'Payment', `A waived late fine was put back on ${invoice.number}`);
    return { invoice };
  });
}
