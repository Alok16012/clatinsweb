export const dynamic = 'force-dynamic';
import { notFound, redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { getRow, normalizeInvoice } from '@/lib/crmStore';
import { editorData } from '@/lib/crmPage';
import { docPath } from '@/lib/docLink';
import type { Invoice } from '@/lib/crm';
import InvoiceEditor from '../InvoiceEditor';

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthenticated())) redirect('/admin/login');
  const [raw, { props }] = await Promise.all([getRow<Invoice>('invoices', Number((await params).id)).catch(() => null), editorData()]);
  if (!raw) notFound();
  const inv = normalizeInvoice(raw);
  return <InvoiceEditor key={inv.id} {...props} initial={inv} sharePath={docPath('i', inv.id)} />;
}
