import { listInvoices, listLeads, listStudents, StoreError } from './crmStore';
import type { CrmLead, Invoice, Student } from './crm';

/** Loads CRM/LMS data for server pages without crashing when the DB isn't ready. */
export async function loadCrm<K extends 'leads' | 'students' | 'invoices'>(...keys: K[]) {
  const out: { leads: CrmLead[]; students: Student[]; invoices: Invoice[]; warning?: string } = { leads: [], students: [], invoices: [] };
  await Promise.all(keys.map(async (k) => {
    try {
      if (k === 'leads') out.leads = await listLeads();
      if (k === 'students') out.students = await listStudents();
      if (k === 'invoices') out.invoices = await listInvoices();
    } catch (e) {
      out.warning = e instanceof StoreError || e instanceof Error ? e.message : 'Could not load data';
    }
  }));
  return out;
}
