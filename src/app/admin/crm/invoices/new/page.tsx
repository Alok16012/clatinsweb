export const dynamic = 'force-dynamic';
import { can } from '@/lib/access';
import { requirePage } from '@/lib/auth';
import { todayISO } from '@/lib/crm';
import { editorData, newBill } from '@/lib/crmPage';
import InvoiceEditor from '../InvoiceEditor';

export default async function NewInvoicePage({ searchParams }: { searchParams: Promise<{ lead?: string }> }) {
  const who = await requirePage('billing');
  const { settings: s, props } = await editorData();
  const bill = await newBill(can(who, 'leads') ? (await searchParams).lead : undefined, s.tax_percent, s.invoice_terms);
  return <InvoiceEditor {...props} initial={{ ...bill, due_date: todayISO(s.invoice_due_days), student_id: null, quotation_id: null, status: '', payments: [] }} />;
}
