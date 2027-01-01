'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { btnGhost, btnPrimary, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import ListSelect from '@/components/crm/ListSelect';
import { adminApi } from '@/lib/adminApi';
import { fmtDate, inr, invoiceTotals, keptOf, todayISO, type Invoice } from '@/lib/crm';

type Bill = Pick<Invoice, 'id' | 'number' | 'items' | 'discount' | 'tax_percent' | 'payments' | 'refunds' | 'status'>;

/** Refunds given on a student's invoices, and a form for a new one: everything, or a part. */
export default function Refunds({ bills, admin, onSaved }: { bills: Bill[]; admin: boolean; onSaved?: (inv: Invoice) => void }) {
  const router = useRouter();
  const open = bills.filter((b) => keptOf(b) > 0), given = bills.flatMap((b) => (b.refunds ?? []).map((r) => ({ ...r, bill: b }))).sort((a, b) => b.date.localeCompare(a.date));
  const [f, setF] = useState<{ id: number; full: boolean; amount: string; date: string; mode: string; reference: string; reason: string; close: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const bill = f && open.find((b) => b.id === f.id), left = bill ? keptOf(bill) : 0, due = bill && bill.status !== 'cancelled' ? invoiceTotals(bill).balance : 0;
  const amount = f?.full ? left : Number(f?.amount) || 0;

  async function run(job: () => Promise<{ invoice: Invoice }>) {
    setBusy(true); setErr('');
    try { const { invoice } = await job(); setF(null); onSaved?.(invoice); router.refresh(); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  const save = () => f && run(() => adminApi(`/api/admin/crm/invoices/${f.id}/refunds`, 'POST', { ...f, close: f.close && due > 0 }));
  const remove = (id: number, voucher: string, n: number) => confirm(`Remove the refund of ${inr(n)}? Do this only if it was entered by mistake.`) && run(() => adminApi(`/api/admin/crm/invoices/${id}/refunds?voucher=${encodeURIComponent(voucher)}`, 'DELETE'));

  return (
    <div className="px-5 py-4">
      {err && !f && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
      {given.length > 0 && <ul className="mb-3 divide-y divide-gray-100">{given.map((r) => (
        <li key={r.voucher} className="py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <b className="text-[#B42318]">− {inr(r.amount)}</b><span className="text-gray-600">{[fmtDate(r.date), r.mode, r.reference, r.reason, r.by && `by ${r.by}`].filter(Boolean).join(' · ')}</span>
          <span className="ml-auto flex gap-1"><Link target="_blank" className={btnGhost} href={`/admin/crm/invoices/${r.bill.id}/print?receipt=${encodeURIComponent(r.voucher)}`}>Voucher {r.voucher.split('-').at(-1)}</Link>
            {admin && <button type="button" disabled={busy} className={`${btnGhost} hover:!text-red-600`} onClick={() => remove(r.bill.id, r.voucher, r.amount)}>Remove</button>}</span>
        </li>))}</ul>}
      {open.length ? <button type="button" className={btnSecondary} onClick={() => { setErr(''); setF({ id: open[0].id, full: true, amount: '', date: todayISO(), mode: open[0].payments.at(-1)?.mode ?? 'Cash', reference: '', reason: '', close: false }); }}>Give a refund</button>
        : <p className="text-sm text-gray-500">{given.length ? 'Everything received has been given back.' : 'No fee received yet, so there is nothing to refund.'}</p>}
      {f && bill && (
        <Modal title="Give a refund" onClose={() => setF(null)} footer={<button className={btnPrimary} disabled={busy || !(amount > 0) || amount > left || !f.mode} onClick={save}>{busy ? 'Saving…' : `Refund ${inr(amount)}`}</button>}>
          {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
          <p className="mb-3 text-sm text-gray-600">This records the refund and takes it out of Accounts. Give the money back yourself.</p>
          {open.length > 1 && <label className="block mb-3"><span className={labelCls}>Invoice</span><select className={inputCls} value={f.id} onChange={(e) => setF({ ...f, id: Number(e.target.value), close: false })}>{open.map((b) => <option key={b.id} value={b.id}>{b.number}: {inr(keptOf(b))} received</option>)}</select></label>}
          <div className="grid sm:grid-cols-2 gap-2 mb-3" role="radiogroup" aria-label="How much">
            {([[true, 'Full refund', `${inr(left)}, everything received`], [false, 'Part of it', 'You write the amount']] as const).map(([full, title, text]) => (
              <label key={title} className={`cursor-pointer rounded-xl border px-4 py-3 text-sm ${f.full === full ? 'border-[#0056D2] bg-[#F2F6FF]' : 'border-[#E5E9F2]'}`}><input type="radio" name="how-much" className="mr-2" checked={f.full === full} onChange={() => setF({ ...f, full })} /><b>{title}</b><span className="block text-xs text-gray-600">{text}</span></label>))}
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {!f.full && <label className="sm:col-span-2"><span className={labelCls}>Amount to refund (₹), up to {inr(left)}</span><input type="number" min={0} max={left} step="any" className={inputCls} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></label>}
            <label><span className={labelCls}>Date</span><input type="date" max={todayISO()} className={inputCls} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
            <ListSelect list="payment_modes" label="Given back by" blank="Choose" value={f.mode} onChange={(mode) => setF({ ...f, mode })} />
            <label><span className={labelCls}>UTR / cheque no.</span><input className={inputCls} value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} /></label>
            <label><span className={labelCls}>Reason</span><input className={inputCls} placeholder="Left the course" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></label>
          </div>
          {due > 0 && <label className="mt-4 flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={f.close} onChange={(e) => setF({ ...f, close: e.target.checked })} /><span><b>Also cancel the {inr(due)} still to pay.</b> Tick this if the student is leaving. The invoice is cancelled and stays on record.</span></label>}
        </Modal>
      )}
    </div>
  );
}
