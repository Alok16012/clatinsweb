'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { fmtDate, inr, INVOICE_STATUSES, invoiceTotals, feeDues, isOverdue, refundedOf, statusMeta, todayISO, type Invoice } from '@/lib/crm';
import { BulkButton, useBulk } from '@/components/crm/Bulk';
import { adminApi } from '@/lib/adminApi';
import { downloadCsv } from '@/lib/csv';
import { Badge, btnSecondary, inputCls } from '@/components/admin/AdminUI';

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'due', label: 'Due (unpaid + partial)' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'paid', label: 'Paid' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function InvoicesList({ invoices }: { invoices: Invoice[] }) {
  const params = useSearchParams();
  const [tab, setTab] = useState(params.get('status') || 'all');
  const [q, setQ] = useState('');

  const shown = invoices.filter((i) => {
    if (tab === 'due' && !['unpaid', 'partial'].includes(i.status)) return false;
    if (tab === 'overdue' && !isOverdue(i)) return false;
    if (tab === 'paid' && i.status !== 'paid') return false;
    if (tab === 'cancelled' && i.status !== 'cancelled') return false;
    if (q) {
      const s = q.toLowerCase();
      if (![i.number, i.bill_name, i.bill_phone, ...i.items.map((it) => it.description)].some((v) => v?.toLowerCase().includes(s))) return false;
    }
    return true;
  });

  const bulk = useBulk(shown, (i) => i.id, (i) => i.number), api = (i: Invoice) => `/api/admin/crm/invoices/${i.id}`;
  const exportCsv = (list = shown) => downloadCsv(`clatians-invoices-${todayISO()}`, ['Number', 'Date', 'Due', 'Name', 'Phone', 'Email', 'GSTIN', 'Items', 'Taxable value', 'Tax', 'Total', 'Paid', 'Refunded', 'Balance', 'Status', 'Receipts'],
    list.map((i) => { const t = invoiceTotals(i); return [i.number, i.date, i.due_date, i.bill_name, i.bill_phone, i.bill_email, i.bill_gstin, i.items.map((it) => it.description).join('; '), t.taxable, t.tax, t.total, t.paid, refundedOf(i), i.status === 'cancelled' ? 0 : t.balance, statusMeta(INVOICE_STATUSES, i.status).label, i.payments.map((p) => `${p.receipt ?? ''} ${p.date} ${p.mode} ${p.amount}`.trim()).join('; ')]; }));

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <div className="flex gap-1.5 overflow-x-auto">
          {TABS.map((t) => (
            <button key={t.value} onClick={() => setTab(t.value)}
              className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold"
              style={tab === t.value ? { background: '#0056D2', color: 'white' } : { background: 'white', color: '#374151', border: '1px solid #E5E7EB' }}>
              {t.label}
            </button>
          ))}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search invoice no., name, phone…" className={`${inputCls} sm:max-w-xs sm:ml-auto`} />
        <button className={btnSecondary} onClick={() => exportCsv()}>Export CSV</button>
      </div>

      {bulk.bar(<>
        <BulkButton onClick={() => exportCsv(bulk.chosen)}>Export</BulkButton>
        <BulkButton onClick={() => confirm(`Cancel ${bulk.names()}? They stay on record but are no longer due.`) && bulk.each('cancelled', (i) => adminApi(api(i), 'PATCH', { status: 'cancelled' }))}>Cancel</BulkButton>
        <BulkButton onClick={() => bulk.each('restored', async (i) => { if (i.status !== 'cancelled') throw new Error('not cancelled'); await adminApi(api(i), 'PATCH', { status: '' }); })}>Restore</BulkButton>
        <BulkButton danger onClick={() => confirm(`Delete ${bulk.names()}? This cannot be undone. Invoices with payments are kept.`) && bulk.each('deleted', (i) => adminApi(api(i), 'DELETE'))}>Delete</BulkButton>
      </>)}
      <div className="bg-white rounded-xl border border-gray-100 overflow-x-auto">
        <table className="w-full text-sm min-w-[760px]">
          <thead>
            <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
              <th className="pl-4 w-8">{bulk.allBox}</th><th className="px-4 py-3 font-semibold">Invoice</th>
              <th className="px-4 py-3 font-semibold">Billed to</th>
              <th className="px-4 py-3 font-semibold">Date</th>
              <th className="px-4 py-3 font-semibold text-right">Total</th>
              <th className="px-4 py-3 font-semibold text-right">Paid</th>
              <th className="px-4 py-3 font-semibold text-right">Balance</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {shown.length === 0 && <tr><td colSpan={8} className="px-4 py-10 text-center text-gray-500">No invoices here yet.</td></tr>}
            {shown.map((i) => {
              const bal = i.status === 'cancelled' ? 0 : i.total - i.paid;
              const overdue = isOverdue(i);
              const next = feeDues(i)[0]?.date;
              return (
                <tr key={i.id} className="hover:bg-gray-50/60">
                  <td className="pl-4">{bulk.box(i)}</td><td className="px-4 py-3"><Link href={`/admin/crm/invoices/${i.id}`} className="font-semibold text-[#0056D2] hover:underline">{i.number}</Link></td>
                  <td className="px-4 py-3"><div className="font-medium text-gray-900">{i.bill_name}</div><div className="text-xs text-gray-500">{i.bill_phone}</div></td>
                  <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">{fmtDate(i.date)}{next && <div style={{ color: overdue ? '#B42318' : undefined }}>Due {fmtDate(next)}</div>}</td>
                  <td className="px-4 py-3 text-right font-semibold">{inr(i.total)}</td>
                  <td className="px-4 py-3 text-right text-[#0F7A4E]">{inr(i.paid)}{refundedOf(i) > 0 && <div className="text-xs text-[#B42318]">− {inr(refundedOf(i))} refunded</div>}</td>
                  <td className="px-4 py-3 text-right font-semibold" style={{ color: bal > 0 ? '#B42318' : '#6B7280' }}>{inr(Math.max(bal, 0))}</td>
                  <td className="px-4 py-3"><Badge {...statusMeta(INVOICE_STATUSES, i.status)} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
