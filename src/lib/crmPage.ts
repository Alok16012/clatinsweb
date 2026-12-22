import { getBatches } from './getData';
import { feeNumber } from './seo';
import { getRow, normalizeLead, settingsOrDefault } from './crmStore';
import type { BillDraft, CatalogItem } from '@/components/crm/BillFields';
import { todayISO } from './crm';

/** What both editors need: institute settings and the live batch list with fees. */
export async function editorData() {
  const [settings, batches] = await Promise.all([settingsOrDefault(), getBatches()]);
  const catalog: CatalogItem[] = batches.map((b) => ({ label: b.name, rate: feeNumber(b.fee) ?? 0 }));
  return { settings, catalog, props: { catalog, homeState: settings.state, instituteName: settings.name } };
}

/** A blank document, filled in from a lead when one is given. */
export async function newBill(leadId: string | undefined, taxPercent: number, terms: string): Promise<BillDraft> {
  const raw = Number(leadId) ? await getRow<Record<string, unknown>>('leads', Number(leadId)).catch(() => null) : null;
  const l = raw ? normalizeLead(raw) : null;
  return {
    date: todayISO(), lead_id: l?.id ?? null, bill_name: l?.name ?? '', bill_guardian: '', bill_phone: l?.phone ?? '', bill_email: l?.email ?? '',
    bill_address: l?.city ?? '', bill_state: '', bill_gstin: '', items: [{ description: l?.program ?? '', qty: 1, rate: 0 }],
    discount: 0, tax_percent: taxPercent, notes: '', terms,
  };
}
