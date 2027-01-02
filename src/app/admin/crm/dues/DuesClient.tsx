'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Badge, btnPrimary, btnSecondary, inputCls, StatCard } from '@/components/admin/AdminUI';
import WhatsApp from '@/components/crm/WhatsApp';
import { fmtDate, inr, todayISO, waLink, type Installment } from '@/lib/crm';
import { BulkButton, useBulk } from '@/components/crm/Bulk';
import { adminApi } from '@/lib/adminApi';
import { DELETED } from '@/lib/students';
import { downloadCsv } from '@/lib/csv';

export type DueRow = { id: number; number: string; name: string; phone: string; batch: string; dues: Installment[]; overdue: number; /** Till today. */ fine: number; path: string; deleted: boolean };
const TABS = [{ value: 'overdue', label: 'Overdue' }, { value: 'week', label: 'Due in 7 days' }, { value: 'all', label: 'All unpaid' }];

export default function DuesClient({ rows, institute }: { rows: DueRow[]; institute: string }) {
  const [tab, setTab] = useState('overdue');
  const [q, setQ] = useState('');
  const [batch, setBatch] = useState('');
  const today = todayISO(), week = todayISO(7);
  const sum = (d: Installment[]) => Math.round(d.reduce((s, x) => s + x.amount, 0) * 100) / 100;
  const soon = (r: DueRow) => r.dues.filter((d) => d.date >= today && d.date <= week);
  const daysLate = (r: DueRow) => (r.overdue ? Math.round((Date.parse(today) - Date.parse(r.dues[0].date)) / 864e5) : 0);
  const shown = rows.filter((r) => (tab === 'all' || (tab === 'overdue' ? r.overdue > 0 : soon(r).length > 0)) && (!batch || r.batch === batch) && (!q || [r.name, r.phone, r.number].some((v) => v.toLowerCase().includes(q.toLowerCase()))))
    .sort((a, b) => (a.dues[0].date || '9').localeCompare(b.dues[0].date || '9'));
  const message = (r: DueRow) => {
    const next = r.dues.find((d) => d.date >= today);
    const what = r.overdue ? `a fee of ${inr(r.overdue)} is overdue since ${fmtDate(r.dues[0].date)}${r.fine ? `, and a late fine of ${inr(r.fine)} has been added till today. Please pay ${inr(r.overdue + r.fine)} now, as the fine grows every day` : ''}` : next ? `a fee of ${inr(next.amount)} is due on ${fmtDate(next.date)}` : `a fee of ${inr(sum(r.dues))} is still to be paid`;
    return `Dear Parent, this is a reminder from ${institute}. For ${r.name}, ${what}. Invoice and ways to pay: ${window.location.origin}${r.path}\nPlease ignore this if you have already paid.`;
  };
  const bulk = useBulk(shown, (r) => r.id, (r) => r.name), [sent, setSent] = useState<Set<number>>(new Set());
  const next = bulk.chosen.find((r) => !sent.has(r.id) && r.phone.replace(/\D/g, '').length >= 10), left = bulk.chosen.filter((r) => !sent.has(r.id) && r.phone.replace(/\D/g, '').length >= 10).length;
  const exportCsv = (list = shown) => downloadCsv(`fee-dues-${today}`, ['Student', 'Phone', 'Batch', 'Invoice', 'Overdue', 'Days late', 'Late fine', 'Next date', 'Still to pay'], list.map((r) => [r.name, r.phone, r.batch, r.number, r.overdue, daysLate(r), r.fine, r.dues.find((d) => d.date >= today)?.date ?? '', sum(r.dues)]));

  return (
    <div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Overdue now" value={inr(rows.reduce((s, r) => s + r.overdue, 0))} hint={`${rows.filter((r) => r.overdue).length} invoices`} tone="#B42318" />
        {rows.some((r) => r.fine) && <StatCard label="Late fine till today" value={inr(rows.reduce((s, r) => s + r.fine, 0))} hint="On top of the fee" tone="#B42318" />}
        <StatCard label="Due in 7 days" value={inr(rows.reduce((s, r) => s + sum(soon(r)), 0))} tone="#A1450F" />
        <StatCard label="Still to come in all" value={inr(rows.reduce((s, r) => s + sum(r.dues), 0))} />
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-4">
        <div className="flex gap-1.5">{TABS.map((t) => <button key={t.value} aria-pressed={tab === t.value} onClick={() => setTab(t.value)} className="px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap" style={tab === t.value ? { background: '#0056D2', color: 'white' } : { background: 'white', color: '#374151', border: '1px solid #E5E7EB' }}>{t.label}</button>)}</div>
        <input aria-label="Search" placeholder="Search name, phone, invoice…" className={`${inputCls} sm:max-w-xs sm:ml-auto`} value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Batch" className={`${inputCls} sm:max-w-[180px]`} value={batch} onChange={(e) => setBatch(e.target.value)}><option value="">All batches</option>{[...new Set(rows.map((r) => r.batch).filter(Boolean))].map((b) => <option key={b}>{b}</option>)}</select>
        <button className={btnSecondary} onClick={() => exportCsv()}>Export CSV</button>
      </div>
      {bulk.bar(<>
        {next ? <a className={`${btnPrimary} !py-2`} target="_blank" rel="noopener noreferrer" href={waLink(next.phone)} onClick={(e) => { e.currentTarget.href = waLink(next.phone, message(next)); setSent(new Set([...sent, next.id])); }}>Remind {next.name} ({left} left)</a> : <span className="text-sm text-[#0F7A4E] font-semibold">Everyone with a number is reminded</span>}
        <BulkButton onClick={() => exportCsv(bulk.chosen)}>Export</BulkButton>
        <BulkButton danger onClick={() => confirm(`Cancel the invoices of ${bulk.names()}? They stay on record but nothing more is due.`) && bulk.each('cancelled', (r) => adminApi(`/api/admin/crm/invoices/${r.id}`, 'PATCH', { status: 'cancelled' }))}>Cancel invoices</BulkButton>
      </>)}
      <div className="bg-white rounded-2xl border border-[#E5E9F2] overflow-x-auto">
        <table className="w-full text-sm min-w-[860px]"><thead><tr className="text-left text-xs text-gray-500 border-b border-gray-100"><th className="pl-4 w-8">{bulk.allBox}</th>{['Student', 'Invoice', 'Overdue', 'Late fine', 'Next instalment', 'Still to pay', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-gray-50">
            {shown.length === 0 && <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-500">{tab === 'overdue' ? 'No fee is overdue.' : 'Nothing here.'}</td></tr>}
            {shown.map((r) => { const next = r.dues.find((d) => d.date >= today); return (
              <tr key={r.id}>
                <td className="pl-4">{bulk.box(r)}</td>
                <td className="px-4 py-3"><div className="font-semibold text-gray-900">{r.name}{r.deleted && <span className="ml-2"><Badge {...DELETED} /></span>}</div><div className="text-xs text-gray-500">{[r.batch, r.phone].filter(Boolean).join(' · ')}</div></td>
                <td className="px-4"><Link href={`/admin/crm/invoices/${r.id}`} className="font-semibold text-[#0056D2] hover:underline">{r.number}</Link></td>
                <td className="px-4">{r.overdue ? <><b className="text-[#B42318]">{inr(r.overdue)}</b><div className="text-xs text-gray-500">{daysLate(r)} {daysLate(r) === 1 ? 'day' : 'days'} late</div></> : '—'}</td>
                <td className="px-4">{r.fine ? <b className="text-[#B42318]">{inr(r.fine)}</b> : '—'}</td>
                <td className="px-4">{next ? <>{inr(next.amount)}<div className="text-xs text-gray-500">{fmtDate(next.date)}</div></> : '—'}</td>
                <td className="px-4 font-bold">{inr(sum(r.dues))}</td>
                <td className="px-4 text-right"><Remind phone={r.phone} text={() => message(r)} /></td>
              </tr>); })}
          </tbody></table>
      </div>
    </div>
  );
}

/** The message holds this site's address, which is only known in the browser. */
function Remind({ phone, text }: { phone: string; text: () => string }) {
  return <WhatsApp phone={phone} text={typeof window === 'undefined' ? '' : text()} label="Remind" />;
}
