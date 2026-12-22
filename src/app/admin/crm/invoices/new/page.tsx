export const dynamic = 'force-dynamic';
import { redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { todayISO } from '@/lib/crm';
import { editorData, newBill } from '@/lib/crmPage';
import InvoiceEditor from '../InvoiceEditor';

export default async function NewInvoicePage({ searchParams }: { searchParams: Promise<{ lead?: string }> }) {
  if (!(await isAuthenticated())) redirect('/admin/login');
  const { settings: s, props } = await editorData();
  const bill = await newBill((await searchParams).lead, s.tax_percent, s.invoice_terms);
  return <InvoiceEditor {...props} initial={{ ...bill, due_date: todayISO(s.invoice_due_days), student_id: null, quotation_id: null, status: '', payments: [] }} />;
}
