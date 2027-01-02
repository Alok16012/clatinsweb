'use client';
import { useState } from 'react';
import { adminApi } from '@/lib/adminApi';
import { fmtDate, inr, lateFine, lateFines, lateSum, type FineRule, type Invoice } from '@/lib/crm';
import { btnGhost, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';

/** The late fine so far, how it is made up, and letting it go. Shown only when there is something to say. */
export default function LateFine({ inv, rule, dirty, onSaved }: { inv: Invoice; rule: FineRule; dirty: boolean; onSaved: (i: Invoice) => void }) {
  const [reason, setReason] = useState('');
  const [all, setAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const fines = lateFines(inv, rule), due = lateFine(inv, rule), waivers = inv.waivers ?? [], url = `/api/admin/crm/invoices/${inv.id}/fine`;
  if (!fines.length && !waivers.length) return null;

  async function run(path: string, method: 'POST' | 'DELETE', body?: unknown) {
    setBusy(true); setErr('');
    try { onSaved((await adminApi<{ invoice: Invoice }>(path, method, body)).invoice); setReason(''); setAll(false); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  return (
    <section className="bg-white rounded-2xl border border-[#E5E9F2] p-5">
      <h2 className="font-bold text-[#07133B] mb-2">Late fine{due > 0 && <span className="text-[#B42318]">: {inr(due)} till today</span>}</h2>
      {fines.length > 0 && <>
        <ul className="text-sm text-gray-600 space-y-1">{fines.map((f) => <li key={f.date}>Due {fmtDate(f.date)}: <b className="text-gray-900">{inr(f.fine)}</b> for {f.days} {f.days === 1 ? 'day' : 'days'}{f.less > 0 && `, after ${inr(f.less)} already paid or waived`}</li>)}</ul>
        <p className="text-xs text-gray-500 mt-1">{inr(rule.fine_per_day)} is added each day{rule.fine_max > 0 ? `, up to ${inr(rule.fine_max)} for one instalment` : ''}, until that fee is paid.</p>
        {dirty ? <p className="text-sm text-[#A1450F] mt-3">Save your changes before waiving the fine.</p> : (
          <div className="mt-3 flex flex-wrap items-end gap-3 rounded-xl bg-[#F7F9FB] p-3">
            <label className="flex-1 min-w-[180px]"><span className={labelCls}>Reason for waiving</span><input className={inputCls} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
            <label className="flex items-center gap-2 text-sm py-2"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />No fine from now on either</label>
            <button type="button" className={btnSecondary} disabled={busy} onClick={() => run(url, 'POST', { reason, all })}>Waive {inr(due)}</button>
          </div>
        )}
      </>}
      {waivers.length > 0 && <ul className="mt-3 divide-y divide-gray-100">{waivers.map((w) => (
        <li key={w.id} className="py-2 flex flex-wrap items-center gap-x-3 text-sm text-gray-600"><b className="text-gray-900">{inr(lateSum(w.late))} waived</b><span>{[fmtDate(w.date), w.all && 'no fine from then on', w.reason, w.by && `by ${w.by}`].filter(Boolean).join(' · ')}</span>
          <button type="button" disabled={busy || inv.status === 'cancelled'} className={`${btnGhost} ml-auto`} onClick={() => run(`${url}?waiver=${w.id}`, 'DELETE')}>Undo</button></li>))}</ul>}
      {err && <p role="alert" className="mt-2 text-sm font-semibold text-red-600">{err}</p>}
    </section>
  );
}
