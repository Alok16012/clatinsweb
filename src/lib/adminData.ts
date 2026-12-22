import { listInvoices, listLeads, listQuotations } from './crmStore';
import type { CrmLead, Invoice, Quotation } from './crm';

/** Loads CRM data for server pages without crashing when the DB isn't ready. */
export async function loadCrm(...keys: ('leads' | 'invoices' | 'quotations')[]) {
  const out: { leads: CrmLead[]; invoices: Invoice[]; quotations: Quotation[]; warning?: string } = { leads: [], invoices: [], quotations: [] };
  await Promise.all(keys.map(async (k) => {
    try {
      if (k === 'leads') out.leads = await listLeads();
      if (k === 'invoices') out.invoices = await listInvoices();
      if (k === 'quotations') out.quotations = await listQuotations();
    } catch (e) {
      out.warning = e instanceof Error ? e.message : 'Could not load data';
    }
  }));
  return out;
}
