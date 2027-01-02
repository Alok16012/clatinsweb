'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { btnPrimary, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import ListSelect, { BatchSelect } from '@/components/crm/ListSelect';
import ShiftSelect from '@/components/crm/ShiftSelect';
import { adminApi } from '@/lib/adminApi';
import { fmtDate, inr, type LeadDetails } from '@/lib/crm';
import type { Welcome } from '@/lib/admission';
import { AdmissionDone, FeeFields, NO_FEE, useBatchFee, withFee, type Fee } from './Admission';
import { DOCUMENTS, type Batch, type Student } from '@/lib/students';

/** A won lead waiting for the office. `twin` is a student who already has this number. */
export type Waiting = { student: Student; by: string; details: LeadDetails; twin: string; billed: string };
type Decision = 'approve' | 'back';

export default function VerifyPanel({ waiting, batches, billing }: { waiting: Waiting[]; batches: Batch[]; billing: boolean }) {
  const [open, setOpen] = useState<Waiting | null>(null);
  if (!waiting.length) return null;
  return (
    <section className="mb-6 rounded-2xl border border-[#F1DFA0] bg-[#FFFDF3] overflow-hidden">
      <header className="px-5 py-3.5 border-b border-[#F1DFA0]"><h2 className="font-bold text-[#07133B]">New admissions to verify ({waiting.length})</h2><p className="text-xs text-gray-600">These leads were marked “Admission done”. Check the details and fee, then approve.</p></header>
      <ul className="divide-y divide-[#F5EBC4]">
        {waiting.map((w) => (
          <li key={w.student.id} className="px-5 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <div className="flex-1 min-w-48"><b className="text-gray-900">{w.student.name}</b><div className="text-xs text-gray-600">{w.student.phone || w.student.email}{w.by && ` · from ${w.by}`} · {fmtDate(w.student.joined)}</div>{w.twin && <div className="text-xs font-semibold text-[#B42318]">Same number as {w.twin}</div>}</div>
            <div className="text-xs text-gray-700">{w.details.batch || 'Batch not decided'}<br />{w.details.fee_agreed ? `Fee ${inr(Number(w.details.fee_agreed))}` : 'Fee not noted'}{Number(w.details.fee_paid) > 0 && `, says ${inr(Number(w.details.fee_paid))} paid`}</div>
            <button className={btnPrimary} onClick={() => setOpen(w)}>Verify</button>
          </li>
        ))}
      </ul>
      {open && <VerifyForm key={open.student.id} w={open} batches={batches} billing={billing} onClose={() => setOpen(null)} />}
    </section>
  );
}

function VerifyForm({ w, batches, billing, onClose }: { w: Waiting; batches: Batch[]; billing: boolean; onClose: () => void }) {
  const router = useRouter();
  const [f, setF] = useState(w.student);
  const [batch, setBatch] = useState(batches.find((b) => b.id === w.student.batch_id)?.name ?? w.details.batch ?? '');
  const [fee, setFee] = useState<Fee>({ ...NO_FEE, fee: w.details.fee_agreed ?? '', pay_mode: w.details.pay_mode ?? '', pay_ref: w.details.pay_ref ?? '' });
  const feeOf = useBatchFee();
  const [done, setDone] = useState<Welcome | null>(null);
  const [back, setBack] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const d = w.details, set = (p: Partial<Student>) => setF((x) => ({ ...x, ...p }));

  async function decide(decision: Decision) {
    setBusy(true); setErr('');
    try {
      const { welcome } = await adminApi<{ welcome: Welcome | null }>(`/api/admin/crm/students/${w.student.id}/verify`, 'POST', decision === 'approve' ? { ...f, ...(w.billed ? {} : fee), batch_name: batch, decision } : { decision, reason });
      if (welcome) setDone(welcome); else { onClose(); router.refresh(); }
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  }
  const field = (key: 'name' | 'phone' | 'guardian_name' | 'guardian_phone' | 'email' | 'dob' | 'school' | 'joined', label: string, type = 'text') => (
    <label className="block"><span className={labelCls}>{label}</span><input type={type} className={inputCls} value={f[key]} onChange={(e) => set({ [key]: e.target.value })} /></label>
  );
  const said: [string, string][] = [['Batch', d.batch ?? ''], ['Fee agreed', d.fee_agreed ? inr(Number(d.fee_agreed)) : ''], ['Paid', Number(d.fee_paid) > 0 ? `${inr(Number(d.fee_paid))}${d.pay_mode ? ` by ${d.pay_mode}` : ''}` : ''], ['Reference', d.pay_ref ?? ''], ['Class', d.class ?? ''], ['Mode', d.mode ?? '']];

  if (done) return <AdmissionDone w={done} onClose={() => { onClose(); router.refresh(); }} />;
  return (
    <Modal wide title={`Verify admission: ${w.student.name}`} onClose={onClose} footer={back ? <>
      <button className={btnSecondary} disabled={busy} onClick={() => setBack(false)}>Cancel</button>
      <button className={btnPrimary} disabled={busy || !reason.trim()} onClick={() => decide('back')}>{busy ? 'Saving…' : 'Send back'}</button>
    </> : <>
      <button className="mr-auto text-sm font-semibold text-red-600 hover:underline" disabled={busy} onClick={() => setBack(true)}>Send back to lead</button>
      <button className={btnPrimary} disabled={busy} onClick={() => decide('approve')}>{busy ? 'Saving…' : 'Approve admission'}</button>
    </>}>
      {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
      {back ? (
        <label className="block"><span className={labelCls}>What is wrong? {w.by || 'The telecaller'} will see this on the lead.</span><textarea autoFocus rows={3} className={inputCls} value={reason} placeholder="Payment not received in the bank" onChange={(e) => setReason(e.target.value)} /></label>
      ) : <>
        {w.twin && <p className="mb-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{w.twin} already has this phone number. Check that this is not the same student.</p>}
        <div className="mb-4 rounded-xl bg-[#F7F9FB] border border-[#E5E9F2] px-4 py-3">
          <h4 className="text-xs font-semibold text-gray-600 mb-1">Told by {w.by || 'the team'}, not checked yet</h4>
          {said.some(([, v]) => v) ? <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">{said.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="inline text-gray-600">{k}: </dt><dd className="inline font-semibold text-gray-900">{v}</dd></div>)}</dl> : <p className="text-sm text-gray-600">No batch or fee was noted on the lead.</p>}
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {field('name', 'Student name *')}{field('phone', 'Student phone', 'tel')}{field('guardian_name', 'Parent name')}{field('guardian_phone', 'Parent phone (WhatsApp)', 'tel')}
          <BatchSelect label="Batch" blank="Not decided" batches={batches} value={batch} onChange={(v, o) => { setBatch(v); if (o?.rate && (!fee.fee || Number(fee.fee) === feeOf(batch))) setFee(withFee(fee, String(o.rate))); }} />
          <ShiftSelect batches={batches} batch={batch} value={f.shift} onChange={(shift) => set({ shift })} />
          {field('joined', 'Joining date', 'date')}<ListSelect free list="targets" label="Target exam and year" value={f.target} onChange={(target) => set({ target })} />{field('school', 'School / class')}{field('dob', 'Date of birth', 'date')}{field('email', 'Email', 'email')}
        </div>
        <fieldset className="mt-4"><legend className={labelCls}>Papers received</legend><div className="flex flex-wrap gap-x-5 gap-y-2">{DOCUMENTS.map((x) => <label key={x} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.documents.includes(x)} onChange={(e) => set({ documents: e.target.checked ? [...f.documents, x] : f.documents.filter((y) => y !== x) })} />{x}</label>)}</div></fieldset>
        {billing && <FeeFields batch={batch} value={fee} onChange={setFee} billed={w.billed} />}
        <p className="mt-4 text-xs text-gray-500">Approving gives the roll number. Write “Received now” only after you have checked the money yourself. A student in an online batch is listed under Online.</p>
      </>}
    </Modal>
  );
}
