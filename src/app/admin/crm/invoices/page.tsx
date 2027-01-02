export const dynamic = 'force-dynamic';
import { Suspense } from 'react';
import Link from 'next/link';
import { can } from '@/lib/access';
import { requirePage } from '@/lib/auth';
import { loadCrm } from '@/lib/adminData';
import { inr, lateFine, refundedOf } from '@/lib/crm';
import { btnPrimary, DbNotice, PageHeader, StatCard } from '@/components/admin/AdminUI';
import { settingsOrDefault } from '@/lib/crmStore';
import InvoicesList from './InvoicesList';
import { syncAppFirst } from '@/lib/appSync';
import { invoicePlaces } from '@/lib/invoicePlace';

export default async function InvoicesPage() {
  const who = await requirePage('billing');
  await syncAppFirst();
  const { invoices, warning } = await loadCrm('invoices');
  const { options, places } = await invoicePlaces(invoices);
  const rule = await settingsOrDefault(), fines = Object.fromEntries(invoices.map((i) => [i.id, lateFine(i, rule)]).filter(([, n]) => n));
  const live = invoices.filter((i) => i.status !== 'cancelled');
  const billed = live.reduce((s, i) => s + i.total, 0);
  const collected = live.reduce((s, i) => s + i.paid, 0);
  const refunded = invoices.reduce((s, i) => s + refundedOf(i), 0);

  return (
    <div className="max-w-7xl">
      <PageHeader eyebrow="CRM" title="Invoices & payments" subtitle="Bill students and record fees paid in cash, UPI, cheque or bank transfer."
        actions={<Link href="/admin/crm/invoices/new" className={btnPrimary}>+ New invoice</Link>} />
      <DbNotice message={warning} />
      {can(who, 'rep_fees') && <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Invoices" value={live.length} />
        <StatCard label="Billed" value={inr(billed)} />
        <StatCard label="Collected" value={inr(collected)} hint={refunded ? `${inr(refunded)} refunded in all` : undefined} tone="#0F7A4E" />
        <StatCard label="Outstanding" value={inr(billed - collected)} tone="#B42318" />
      </div>}
      <Suspense><InvoicesList invoices={invoices} options={options} places={places} fines={fines} admin={who.admin} /></Suspense>
    </div>
  );
}
