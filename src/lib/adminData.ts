import { listInvoices, listLeads, StoreError } from './crmStore';
import type { CrmLead, Invoice } from './crm';

/** Loads CRM data for server pages without crashing when the DB isn't ready. */
export async function loadCrm<K extends 'leads' | 'invoices'>(...keys: K[]) {
  const out: { leads: CrmLead[]; invoices: Invoice[]; warning?: string } = { leads: [], invoices: [] };
  await Promise.all(keys.map(async (k) => {
    try {
      if (k === 'leads') out.leads = await listLeads();
      if (k === 'invoices') out.invoices = await listInvoices();
    } catch (e) {
      out.warning = e instanceof StoreError || e instanceof Error ? e.message : 'Could not load data';
    }
  }));
  return out;
}
