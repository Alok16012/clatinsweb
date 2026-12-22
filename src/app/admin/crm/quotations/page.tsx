export const dynamic = 'force-dynamic';
import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { loadCrm } from '@/lib/adminData';
import { inr, quoteStatus } from '@/lib/crm';
import { btnPrimary, DbNotice, PageHeader, StatCard } from '@/components/admin/AdminUI';
import QuotationsList from './QuotationsList';

export default async function QuotationsPage() {
  if (!(await isAuthenticated())) redirect('/admin/login');
  const { quotations, warning } = await loadCrm('quotations');
  const by = (...s: string[]) => quotations.filter((q) => s.includes(quoteStatus(q)));
  const won = by('accepted', 'converted'), decided = won.length + by('rejected', 'expired').length;

  return (
    <div className="max-w-7xl">
      <PageHeader eyebrow="CRM" title="Quotations" subtitle="Send a fee proposal, then turn it into an invoice in one click."
        actions={<Link href="/admin/crm/quotations/new" className={btnPrimary}>+ New quotation</Link>} />
      <DbNotice message={warning} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Quotations" value={quotations.length} />
        <StatCard label="Waiting for an answer" value={inr(by('sent').reduce((s, q) => s + q.total, 0))} hint={`${by('sent').length} sent`} />
        <StatCard label="Accepted / invoiced" value={inr(won.reduce((s, q) => s + q.total, 0))} tone="#0F7A4E" />
        <StatCard label="Acceptance rate" value={decided ? `${Math.round((won.length / decided) * 100)}%` : '—'} hint="Of quotations with a result" />
      </div>
      <Suspense><QuotationsList quotations={quotations} /></Suspense>
    </div>
  );
}
