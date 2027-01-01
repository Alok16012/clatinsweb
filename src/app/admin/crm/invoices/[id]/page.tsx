export const dynamic = 'force-dynamic';
import { notFound } from 'next/navigation';
import { requirePage } from '@/lib/auth';
import { getRow, normalizeInvoice } from '@/lib/crmStore';
import { editorData } from '@/lib/crmPage';
import { docPath } from '@/lib/docLink';
import type { Invoice } from '@/lib/crm';
import InvoiceEditor from '../InvoiceEditor';

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const who = await requirePage('billing');
  const [raw, { props }] = await Promise.all([getRow<Invoice>('invoices', Number((await params).id)).catch(() => null), editorData()]);
  if (!raw) notFound();
  const inv = normalizeInvoice(raw);
  return <InvoiceEditor key={inv.id} {...props} admin={who.admin} initial={inv} sharePath={docPath('i', inv.id)} />;
}
