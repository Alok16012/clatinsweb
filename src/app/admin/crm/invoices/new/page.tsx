export const dynamic = 'force-dynamic';
import { can } from '@/lib/access';
import { requirePage } from '@/lib/auth';
import { todayISO } from '@/lib/crm';
import { editorData, newBill, studentBill } from '@/lib/crmPage';
import { getStudent } from '@/lib/studentStore';
import InvoiceEditor from '../InvoiceEditor';

export default async function NewInvoicePage({ searchParams }: { searchParams: Promise<{ lead?: string; student?: string }> }) {
  const who = await requirePage('billing');
  const { settings: s, props } = await editorData();
  const q = await searchParams;
  const student = Number(q.student) && can(who, 'students') ? await getStudent(Number(q.student)).catch(() => null) : null;
  const bill = student ? await studentBill(student, s.tax_percent, s.invoice_terms) : await newBill(can(who, 'leads') ? q.lead : undefined, s.tax_percent, s.invoice_terms);
  return <InvoiceEditor {...props} initial={{ ...bill, due_date: todayISO(s.invoice_due_days), student_id: student?.id ?? null, quotation_id: null, status: '', payments: [] }} />;
}
