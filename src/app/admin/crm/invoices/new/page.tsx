export const dynamic = 'force-dynamic';
import { redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { loadCrm } from '@/lib/adminData';
import { todayISO } from '@/lib/crm';
import { DbNotice } from '@/components/admin/AdminUI';
import InvoiceEditor, { type InvoiceDraft } from '../InvoiceEditor';

export default async function NewInvoicePage({ searchParams }: { searchParams: Promise<{ student?: string; lead?: string }> }) {
  if (!(await isAuthenticated())) redirect('/admin/login');
  const sp = await searchParams;
  const { students, leads, warning } = await loadCrm('students', 'leads');

  const due = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const draft: InvoiceDraft = {
    date: todayISO(), due_date: due, student_id: null, bill_name: '', bill_phone: '', bill_email: '', bill_address: '',
    items: [{ description: '', qty: 1, rate: 0 }], discount: 0, tax_percent: 0, status: '', payments: [], notes: '',
  };

  const s = students.find((x) => String(x.id) === sp.student);
  const l = leads.find((x) => String(x.id) === sp.lead);
  if (s) {
    Object.assign(draft, { student_id: s.id, bill_name: s.name, bill_phone: s.phone, bill_email: s.email, bill_address: s.city,
      items: [{ description: `Course fee — ${s.batch_name || 'CLATians program'}`, qty: 1, rate: s.fee_total }] });
  } else if (l) {
    Object.assign(draft, { bill_name: l.name, bill_phone: l.phone, bill_email: l.email, bill_address: l.city,
      items: [{ description: l.program ? `Course fee — ${l.program}` : '', qty: 1, rate: 0 }] });
  }

  const options = students.map((x) => ({ id: x.id, name: x.name, phone: x.phone, email: x.email, city: x.city, batch_name: x.batch_name, fee_total: x.fee_total }));
  return (<><DbNotice message={warning} /><InvoiceEditor initial={draft} students={options} /></>);
}
