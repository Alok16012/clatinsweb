export const dynamic = 'force-dynamic';
import { notFound, redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { getRow, normalizeInvoice } from '@/lib/crmStore';
import { loadCrm } from '@/lib/adminData';
import type { Invoice } from '@/lib/crm';
import InvoiceEditor from '../InvoiceEditor';

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthenticated())) redirect('/admin/login');
  const { id } = await params;
  const raw = await getRow<Invoice>('invoices', Number(id)).catch(() => null);
  if (!raw) notFound();
  const inv = normalizeInvoice(raw);
  const { students } = await loadCrm('students');
  const options = students.map((x) => ({ id: x.id, name: x.name, phone: x.phone, email: x.email, city: x.city, batch_name: x.batch_name, fee_total: x.fee_total }));
  return <InvoiceEditor key={inv.id} initial={inv} students={options} />;
}
