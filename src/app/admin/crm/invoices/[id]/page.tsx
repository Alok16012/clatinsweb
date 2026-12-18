export const dynamic = 'force-dynamic';
import { notFound, redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { getRow, normalizeInvoice } from '@/lib/crmStore';
import type { Invoice } from '@/lib/crm';
import InvoiceEditor from '../InvoiceEditor';

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthenticated())) redirect('/admin/login');
  const { id } = await params;
  const raw = await getRow<Invoice>('invoices', Number(id)).catch(() => null);
  if (!raw) notFound();
  const inv = normalizeInvoice(raw);
  return <InvoiceEditor key={inv.id} initial={inv} />;
}
