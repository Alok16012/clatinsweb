export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { loadCrm } from '@/lib/adminData';
import { fmtDate, inr, INVOICE_STATUSES, LEAD_STATUSES, statusMeta } from '@/lib/crm';
import { Badge, btnPrimary, btnSecondary, DbNotice, HubLink, PageHeader, Panel, StatCard } from '@/components/admin/AdminUI';

export default async function CrmHub() {
  if (!(await isAuthenticated())) redirect('/admin/login');
  const { leads, invoices, warning } = await loadCrm('leads', 'invoices');

  const live = invoices.filter((i) => i.status !== 'cancelled');
  const billed = live.reduce((s, i) => s + i.total, 0);
  const collected = live.reduce((s, i) => s + i.paid, 0);
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
  const thisMonth = live.flatMap((i) => i.payments).filter((p) => p.date >= monthStart).reduce((s, p) => s + p.amount, 0);
  const converted = leads.filter((l) => l.status === 'converted').length;

  return (
    <div className="max-w-6xl">
      <PageHeader
        eyebrow="CRM · Sales & Fees" title="Leads, invoices & payments"
        subtitle="Track every enquiry — website or walk-in — and collect fees online or offline."
        actions={<><Link href="/admin/leads?add=1" className={btnSecondary}>+ Add lead</Link><Link href="/admin/crm/invoices/new" className={btnPrimary}>+ New invoice</Link></>}
      />
      <DbNotice message={warning} />

      {/* Pipeline */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
        {LEAD_STATUSES.map((s) => (
          <Link key={s.value} href={`/admin/leads?status=${s.value}`} className="bg-white rounded-xl p-4 border border-gray-100 hover:shadow-md transition">
            <div className="text-xs font-semibold" style={{ color: s.color }}>{s.label}</div>
            <div className="text-2xl font-bold text-gray-900 mt-1">{leads.filter((l) => l.status === s.value).length}</div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total billed" value={inr(billed)} href="/admin/crm/invoices" />
        <StatCard label="Collected" value={inr(collected)} tone="#0F7A4E" href="/admin/crm/invoices?status=paid" />
        <StatCard label="Outstanding" value={inr(billed - collected)} tone="#B42318" href="/admin/crm/invoices?status=due" />
        <StatCard label="Collected this month" value={inr(thisMonth)} hint={`Conversion: ${leads.length ? Math.round((converted / leads.length) * 100) : 0}% of leads`} tone="#6D28D9" />
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mb-6">
        <HubLink href="/admin/leads" icon="📋" title="Leads" desc="Status, notes, follow-ups, convert to student" count={leads.length} />
        <HubLink href="/admin/crm/invoices" icon="🧾" title="Invoices & Payments" desc="Create invoices, record cash/UPI/cheque payments, print" count={invoices.length} />
      </div>

      <Panel title="Recent invoices" action={<Link href="/admin/crm/invoices" className="text-sm font-semibold text-[#0056D2]">View all →</Link>}>
        {invoices.length === 0 ? <p className="px-5 py-8 text-sm text-gray-500 text-center">No invoices yet.</p> : (
          <div className="divide-y divide-gray-50">
            {invoices.slice(0, 6).map((i) => (
              <Link key={i.id} href={`/admin/crm/invoices/${i.id}`} className="px-5 py-3 flex items-center gap-3 hover:bg-gray-50">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-gray-900 truncate">{i.number} · {i.bill_name}</div>
                  <div className="text-xs text-gray-500">{fmtDate(i.date)}</div>
                </div>
                <div className="text-sm font-semibold text-gray-900">{inr(i.total)}</div>
                <Badge {...statusMeta(INVOICE_STATUSES, i.status)} />
              </Link>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
