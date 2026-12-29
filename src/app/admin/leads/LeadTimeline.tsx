'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import ListSelect from '@/components/crm/ListSelect';
import { adminApi } from '@/lib/adminApi';
import { fmtDate, inr, INVOICE_STATUSES, QUOTE_STATUSES, quoteStatus, statusMeta, type Activity, type Invoice, type Quotation } from '@/lib/crm';
import { Badge, btnSecondary, inputCls } from '@/components/admin/AdminUI';

/** Everything that happened with one lead: documents, calls, notes and status changes. */
export default function LeadTimeline({ leadId, invoices, quotations }: { leadId: number; invoices: Invoice[]; quotations: Quotation[] }) {
  const [list, setList] = useState<Activity[] | null>(null);
  const [type, setType] = useState<string>('Call');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    let on = true;
    adminApi<{ activities: Activity[] }>(`/api/admin/crm/activities?lead=${leadId}`).then((r) => on && setList(r.activities)).catch((e) => { if (on) { setList([]); setErr(e.message); } });
    return () => { on = false; };
  }, [leadId]);

  async function add() {
    setBusy(true); setErr('');
    try {
      const { activity } = await adminApi<{ activity: Activity }>('/api/admin/crm/activities', 'POST', { lead_id: leadId, type, text });
      setList((l) => [activity, ...(l ?? [])]); setText('');
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  const docs = [
    ...quotations.map((q) => ({ key: `q${q.id}`, href: `/admin/crm/quotations/${q.id}`, number: q.number, total: q.total, badge: statusMeta(QUOTE_STATUSES, quoteStatus(q)) })),
    ...invoices.map((i) => ({ key: `i${i.id}`, href: `/admin/crm/invoices/${i.id}`, number: i.number, total: i.total, badge: statusMeta(INVOICE_STATUSES, i.status) })),
  ];

  return (
    <div className="mt-5 pt-4 border-t border-gray-100">
      {docs.length > 0 && (
        <ul className="mb-4 divide-y divide-gray-100 rounded-xl border border-[#E5E9F2]">
          {docs.map((d) => <li key={d.key}><Link href={d.href} className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-gray-50"><b className="text-[#0056D2]">{d.number}</b><span className="ml-auto font-semibold">{inr(d.total)}</span><Badge {...d.badge} /></Link></li>)}
        </ul>
      )}
      <h4 className="font-bold text-sm text-[#07133B] mb-2">Activity</h4>
      <div className="flex flex-col sm:flex-row gap-2">
        <ListSelect hideLabel list="activities" label="Activity type" blank={null} className="sm:w-36 shrink-0" value={type} onChange={(v) => setType(v || 'Note')} />
        <input aria-label="What happened" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && text.trim() && !busy) add(); }} placeholder="Parent asked about the morning batch" className={inputCls} />
        <button onClick={add} disabled={busy || !text.trim()} className={btnSecondary}>Log</button>
      </div>
      {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
      <ul className="mt-3 space-y-2">
        {list === null && <li className="text-sm text-gray-500">Loading…</li>}
        {list?.length === 0 && !err && <li className="text-sm text-gray-500">Nothing logged yet.</li>}
        {list?.map((a) => (
          <li key={a.id} className="text-sm flex gap-3"><span className="w-20 shrink-0 text-xs font-semibold text-[#0056D2] pt-0.5">{a.type}</span><span className="flex-1 text-gray-800">{a.text}{a.by_name && <span className="text-xs text-gray-500"> · {a.by_name}</span>}</span>
            <time className="text-xs text-gray-500 whitespace-nowrap pt-0.5">{fmtDate(a.created_at)}, {new Date(a.created_at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })}</time></li>
        ))}
      </ul>
    </div>
  );
}
