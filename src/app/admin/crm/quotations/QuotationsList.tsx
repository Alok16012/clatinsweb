'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { fmtDate, inr, QUOTE_STATUSES, quoteStatus, statusMeta, todayISO, type Quotation } from '@/lib/crm';
import { BulkButton, BulkPick, useBulk } from '@/components/crm/Bulk';
import { adminApi } from '@/lib/adminApi';
import { downloadCsv } from '@/lib/csv';
import { Badge, btnSecondary, inputCls } from '@/components/admin/AdminUI';

export default function QuotationsList({ quotations }: { quotations: Quotation[] }) {
  const [tab, setTab] = useState(useSearchParams().get('status') || 'all');
  const [q, setQ] = useState('');
  const s = q.toLowerCase();
  const shown = quotations.filter((x) => (tab === 'all' || quoteStatus(x) === tab)
    && (!s || [x.number, x.bill_name, x.bill_phone, x.subject, ...x.items.map((i) => i.description)].some((v) => v?.toLowerCase().includes(s))));

  const bulk = useBulk(shown, (x) => x.id, (x) => x.number), api = (x: Quotation) => `/api/admin/crm/quotations/${x.id}`;
  const exportCsv = (list = shown) => downloadCsv(`clatians-quotations-${todayISO()}`, ['Number', 'Date', 'Valid until', 'Name', 'Phone', 'Email', 'Subject', 'Items', 'Total', 'Status'],
    list.map((x) => [x.number, x.date, x.valid_until, x.bill_name, x.bill_phone, x.bill_email, x.subject, x.items.map((i) => i.description).join('; '), x.total, statusMeta(QUOTE_STATUSES, quoteStatus(x)).label]));

  return (
    <div>
      <div className="flex flex-col lg:flex-row gap-2 mb-4">
        <div className="flex gap-1.5 overflow-x-auto">
          {[{ value: 'all', label: 'All' }, ...QUOTE_STATUSES].map((t) => (
            <button key={t.value} onClick={() => setTab(t.value)} className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold"
              style={tab === t.value ? { background: '#0056D2', color: 'white' } : { background: 'white', color: '#374151', border: '1px solid #E5E7EB' }}>{t.label}</button>
          ))}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search number, name, phone…" aria-label="Search quotations" className={`${inputCls} lg:max-w-xs lg:ml-auto`} />
        <button className={btnSecondary} onClick={() => exportCsv()}>Export CSV</button>
      </div>
      {bulk.bar(<>
        <BulkPick label="Mark as" options={QUOTE_STATUSES.filter((x) => ['draft', 'sent', 'accepted', 'rejected'].includes(x.value)).map(({ value, label }) => ({ value, label }))} onPick={(status, l) => bulk.each(`marked ${l}`, (x) => adminApi(api(x), 'PATCH', { status }))} />
        <BulkButton onClick={() => exportCsv(bulk.chosen)}>Export</BulkButton>
        <BulkButton danger onClick={() => confirm(`Delete ${bulk.names()}? This cannot be undone. Quotations already invoiced are kept.`) && bulk.each('deleted', (x) => adminApi(api(x), 'DELETE'))}>Delete</BulkButton>
      </>)}
      <div className="bg-white rounded-xl border border-gray-100 overflow-x-auto">
        <table className="w-full text-sm min-w-[720px]">
          <thead><tr className="text-left text-xs text-gray-500 border-b border-gray-100"><th className="pl-4 w-8">{bulk.allBox}</th>{['Quotation', 'Prepared for', 'Date', 'Total', 'Status'].map((h) => <th key={h} className={`px-4 py-3 font-semibold ${h === 'Total' ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-gray-50">
            {shown.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-gray-500">No quotations here yet.</td></tr>}
            {shown.map((x) => (
              <tr key={x.id} className="hover:bg-gray-50/60">
                <td className="pl-4">{bulk.box(x)}</td><td className="px-4 py-3"><Link href={`/admin/crm/quotations/${x.id}`} className="font-semibold text-[#0056D2] hover:underline">{x.number}</Link></td>
                <td className="px-4 py-3"><div className="font-medium text-gray-900">{x.bill_name}</div><div className="text-xs text-gray-500">{x.subject || x.items[0]?.description}</div></td>
                <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">{fmtDate(x.date)}{x.valid_until && <div>Valid until {fmtDate(x.valid_until)}</div>}</td>
                <td className="px-4 py-3 text-right font-semibold">{inr(x.total)}</td>
                <td className="px-4 py-3"><Badge {...statusMeta(QUOTE_STATUSES, quoteStatus(x))} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
