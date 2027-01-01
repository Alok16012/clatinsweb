'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import ListSelect from '@/components/crm/ListSelect';
import { adminApi } from '@/lib/adminApi';
import { inr, todayISO } from '@/lib/crm';

/** `kept` is the fee received and not given back yet, `due` what is still to pay. Both are null without access to fees. */
export default function CancelAdmission({ id, name, kept, due, mode }: { id: number; name: string; kept: number | null; due: number | null; mode: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ left_on: todayISO(), reason: '', refund: '', amount: '', date: todayISO(), mode, reference: '', cancel_dues: true });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const fees = kept !== null, had = (kept ?? 0) > 0, owes = (due ?? 0) > 0, gives = had && (f.refund === 'full' || f.refund === 'part');
  const amount = f.refund === 'full' ? kept ?? 0 : Number(f.amount) || 0;
  const ready = !!f.reason.trim() && !!f.left_on && (!had || !!f.refund) && (!gives || (amount > 0 && amount <= (kept ?? 0) && !!f.mode));

  // Refreshed on closing, not on an error: the message would disappear with this form.
  const close = () => { setOpen(false); router.refresh(); };
  async function save() {
    setBusy(true); setErr('');
    try {
      await adminApi(`/api/admin/crm/students/${id}/cancel`, 'POST', { ...f, refund: had ? f.refund : 'none', cancel_dues: owes && f.cancel_dues });
      close();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  return (
    <>
      <button className={`${btnSecondary} !text-[#B42318]`} onClick={() => { setErr(''); setOpen(true); }}>Cancel admission</button>
      {open && (
        <Modal title={`Cancel admission: ${name}`} onClose={close} footer={<>
          <button className={btnSecondary} disabled={busy} onClick={close}>Go back</button>
          <button className="rounded-xl bg-[#B42318] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#912018] disabled:opacity-50" disabled={busy || !ready} onClick={save}>{busy ? 'Saving…' : gives && amount > 0 ? `Cancel and refund ${inr(amount)}` : 'Cancel admission'}</button>
        </>}>
          {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
          <p className="mb-3 text-sm text-gray-600">The student is marked “Left”. Attendance, marks and bills stay on record.</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="sm:col-span-2"><span className={labelCls}>Why are they leaving? *</span><input autoFocus className={inputCls} placeholder="Shifting to another city" value={f.reason} onChange={(e) => set({ reason: e.target.value })} /></label>
            <label><span className={labelCls}>Last day *</span><input type="date" max={todayISO()} className={inputCls} value={f.left_on} onChange={(e) => set({ left_on: e.target.value })} /></label>
          </div>
          {had && (
            <fieldset className="mt-4">
              <legend className={labelCls}>Refund * ({inr(kept!)} received)</legend>
              <div className="grid sm:grid-cols-3 gap-2">{([['full', 'Full refund', inr(kept!)], ['part', 'Part of it', 'You write how much'], ['none', 'No refund', 'Nothing goes back']] as const).map(([v, title, hint]) => (
                <label key={v} className={`cursor-pointer rounded-xl border px-3 py-3 text-sm ${f.refund === v ? 'border-[#0056D2] bg-[#F2F6FF]' : 'border-[#E5E9F2]'}`}><input type="radio" name="refund" className="mr-2" checked={f.refund === v} onChange={() => set({ refund: v })} /><b>{title}</b><span className="block text-xs text-gray-600">{hint}</span></label>))}</div>
            </fieldset>
          )}
          {gives && (
            <div className="mt-3 grid sm:grid-cols-2 gap-3">
              {f.refund === 'part' && <label className="sm:col-span-2"><span className={labelCls}>Amount to refund (₹), up to {inr(kept!)}</span><input type="number" min={0} max={kept!} step="any" className={inputCls} value={f.amount} onChange={(e) => set({ amount: e.target.value })} /></label>}
              <label><span className={labelCls}>Refund date</span><input type="date" max={todayISO()} className={inputCls} value={f.date} onChange={(e) => set({ date: e.target.value })} /></label>
              <ListSelect list="payment_modes" label="Given back by" blank="Choose" value={f.mode} onChange={(m) => set({ mode: m })} />
              <label className="sm:col-span-2"><span className={labelCls}>UTR / cheque no.</span><input className={inputCls} value={f.reference} onChange={(e) => set({ reference: e.target.value })} /></label>
              <p className="sm:col-span-2 text-xs text-gray-600">This records the refund and takes it out of Accounts. Give the money back yourself.</p>
            </div>
          )}
          {owes && <label className="mt-4 flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={f.cancel_dues} onChange={(e) => set({ cancel_dues: e.target.checked })} /><span><b>Also cancel the {inr(due!)} still to pay.</b> Untick this if they still have to pay it.</span></label>}
          {!fees && <p className="mt-4 rounded-xl bg-[#FEF4E8] px-4 py-3 text-sm text-[#A1450F]">Fees are not changed. Ask someone with access to invoices to settle the refund and dues.</p>}
        </Modal>
      )}
    </>
  );
}
