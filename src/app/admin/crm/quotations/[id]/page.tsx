export const dynamic = 'force-dynamic';
import { notFound, redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { getRow, normalizeQuotation } from '@/lib/crmStore';
import { editorData } from '@/lib/crmPage';
import { docPath } from '@/lib/docLink';
import type { Quotation } from '@/lib/crm';
import QuotationEditor from '../QuotationEditor';

export default async function QuotationPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthenticated())) redirect('/admin/login');
  const [raw, { props }] = await Promise.all([getRow<Quotation>('quotations', Number((await params).id)).catch(() => null), editorData()]);
  if (!raw) notFound();
  const q = normalizeQuotation(raw);
  // The key makes the form pick up "Invoiced" when you come back after converting.
  return <QuotationEditor key={`${q.id}-${q.invoice_id}`} {...props} initial={q} sharePath={docPath('q', q.id)} />;
}
