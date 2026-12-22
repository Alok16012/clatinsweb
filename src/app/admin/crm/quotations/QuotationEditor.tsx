'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { adminApi } from '@/lib/adminApi';
import { billTotals, fmtDate, inr, QUOTE_STATUSES, quoteStatus, statusMeta, type Quotation } from '@/lib/crm';
import { Badge, btnPrimary, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';
import BillFields, { ShareButtons, Summary, type CatalogItem } from '@/components/crm/BillFields';

export type QuotationDraft = Omit<Quotation, 'id' | 'created_at' | 'number' | 'total'> & { id?: number; number?: string };
const card = 'bg-white rounded-2xl border border-[#E5E9F2] p-5';

export default function QuotationEditor({ initial, catalog, homeState, instituteName, sharePath }: { initial: QuotationDraft; catalog: CatalogItem[]; homeState: string; instituteName: string; sharePath?: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const url = `/api/admin/crm/quotations/${q.id}`;
  const locked = !!q.invoice_id;
  const total = billTotals(q).total;
  const set = (patch: Partial<QuotationDraft>) => { setQ((p) => ({ ...p, ...patch })); setDirty(true); setMsg(null); };

  async function run(fn: () => Promise<string | void>) {
    setBusy(true); setMsg(null);
    try { const text = await fn(); if (text) setMsg({ ok: true, text }); router.refresh(); }
    catch (e) { setMsg({ ok: false, text: (e as Error).message }); } finally { setBusy(false); }
  }
  const save = (extra: Partial<QuotationDraft> = {}, done = 'Saved') => run(async () => {
    const { quotation } = await adminApi<{ quotation: Quotation }>(q.id ? url : '/api/admin/crm/quotations', q.id ? 'PATCH' : 'POST', { ...q, ...extra });
    setDirty(false);
    if (!q.id) { router.replace(`/admin/crm/quotations/${quotation.id}`); return; }
    setQ(quotation);
    return done;
  });
  const convert = () => run(async () => {
    const { invoice_id } = await adminApi<{ invoice_id: number }>(`${url}/convert`, 'POST');
    router.push(`/admin/crm/invoices/${invoice_id}`);
  });
  const remove = () => {
    if (!confirm(`Delete quotation ${q.number}? This cannot be undone.`)) return;
    run(async () => { await adminApi(url, 'DELETE'); router.push('/admin/crm/quotations'); });
  };

  return (
    <div className="max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
        <div>
          <Link href="/admin/crm/quotations" className="text-xs font-semibold text-gray-500 hover:text-[#0056D2]">← Quotations</Link>
          <h1 style={{ color: '#1043E9' }} className="text-2xl font-bold mt-1 flex items-center gap-3">{q.id ? q.number : 'New quotation'}{q.id && <Badge {...statusMeta(QUOTE_STATUSES, quoteStatus(q))} />}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {q.id && <Link href={`/admin/crm/quotations/${q.id}/print`} target="_blank" className={btnSecondary}>View / Print</Link>}
          {!locked && <button onClick={() => save()} disabled={busy} className={btnPrimary}>{busy ? 'Saving…' : q.id ? 'Save changes' : 'Create quotation'}</button>}
          {locked && <Link href={`/admin/crm/invoices/${q.invoice_id}`} className={btnPrimary}>Open invoice</Link>}
        </div>
      </div>
      {msg && <div role="status" className={`mb-4 rounded-xl px-4 py-2.5 text-sm border ${msg.ok ? 'bg-green-50 text-[#0F7A4E] border-green-100' : 'bg-red-50 text-red-700 border-red-100'}`}>{msg.text}</div>}

      <div className="grid xl:grid-cols-[1fr_320px] gap-5 items-start">
        <div className="space-y-5 min-w-0">
          <label className={`${card} block`}><span className={labelCls}>Subject</span><input disabled={locked} className={inputCls} value={q.subject} onChange={(e) => set({ subject: e.target.value })} placeholder="Fee proposal for CLAT 2028 classroom batch" /></label>
          <BillFields d={q} set={set} catalog={catalog} disabled={locked} />
        </div>
        <aside className="xl:sticky xl:top-4 space-y-4">
          <div className={card}>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <label className="block"><span className={labelCls}>Date</span><input type="date" disabled={locked} className={inputCls} value={q.date} onChange={(e) => set({ date: e.target.value })} /></label>
              <label className="block"><span className={labelCls}>Valid until</span><input type="date" disabled={locked} className={inputCls} value={q.valid_until} onChange={(e) => set({ valid_until: e.target.value })} /></label>
            </div>
            <Summary d={q} homeState={homeState} />
          </div>
          {q.id && !locked && (dirty ? <p className={`${card} text-sm text-[#A1450F]`}>Save your changes to send or convert this quotation.</p> : (
            <>
              {sharePath && (
                <div className={card}>
                  <h2 className="font-bold text-[#07133B] mb-2 text-sm">Send to customer</h2>
                  <ShareButtons path={sharePath} phone={q.bill_phone} email={q.bill_email} subject={`Quotation ${q.number} from ${instituteName}`}
                    onSent={() => { if (q.status === 'draft') save({ status: 'sent' }, 'Marked as sent'); }}
                    message={`Dear ${q.bill_name}, here is your quotation ${q.number} from ${instituteName} for ${inr(total)}${q.valid_until ? `, valid until ${fmtDate(q.valid_until)}` : ''}.`} />
                </div>
              )}
              <div className={`${card} space-y-2`}>
                <label className="block"><span className={labelCls}>Status</span>
                  <select className={inputCls} disabled={busy} value={q.status} onChange={(e) => save({ status: e.target.value }, 'Status updated')}>
                    {QUOTE_STATUSES.filter((s) => !['expired', 'converted'].includes(s.value)).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </label>
                <button onClick={convert} disabled={busy || q.status === 'rejected'} className={`${btnPrimary} w-full`}>Convert to invoice</button>
                <button onClick={remove} disabled={busy} className="w-full text-sm font-semibold text-red-600 py-1 hover:underline">Delete quotation</button>
              </div>
            </>
          ))}
          {q.lead_id && <Link className={`${card} block text-sm font-semibold text-[#0056D2]`} href={`/admin/leads?lead=${q.lead_id}`}>Open the lead →</Link>}
        </aside>
      </div>
    </div>
  );
}
