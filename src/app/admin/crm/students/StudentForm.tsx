'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { btnPrimary, inputCls, labelCls } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import ListSelect, { BatchSelect } from '@/components/crm/ListSelect';
import ShiftSelect from '@/components/crm/ShiftSelect';
import { adminApi } from '@/lib/adminApi';
import { todayISO } from '@/lib/crm';
import type { Welcome } from '@/lib/admission';
import { AdmissionDone, FeeFields, NO_FEE, useBatchFee, withFee, type Fee } from './Admission';
import { STUDENT_STATUSES, type Batch, type Student } from '@/lib/students';

export type StudentDraft = Partial<Student> & { batch_name?: string; fee?: string; billed?: string };

/** New admission, or editing a student. */
export default function StudentForm({ initial, batches, billing, onClose }: { initial: StudentDraft; billing?: boolean; batches: Batch[]; onClose: () => void }) {
  const router = useRouter();
  const [f, setF] = useState<StudentDraft>({ joined: todayISO(), status: 'active', ...initial });
  const [batch, setBatch] = useState(batches.find((b) => b.id === initial.batch_id)?.name ?? initial.batch_name ?? '');
  const [fee, setFee] = useState<Fee>({ ...NO_FEE, fee: initial.fee ?? '' });
  const feeOf = useBatchFee();
  const [done, setDone] = useState<Welcome | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [again, setAgain] = useState(false);
  const set = (patch: StudentDraft) => setF((p) => ({ ...p, ...patch }));

  async function save() {
    setBusy(true); setErr('');
    try {
      const { welcome } = await adminApi<{ welcome?: Welcome }>(f.id ? `/api/admin/crm/students/${f.id}` : '/api/admin/crm/students', f.id ? 'PATCH' : 'POST', { ...f, ...(f.id || f.billed ? {} : fee), batch_name: batch, allow_duplicate: again });
      if (welcome) setDone(welcome); else { onClose(); router.refresh(); }
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  type TextKey = 'name' | 'phone' | 'guardian_name' | 'guardian_phone' | 'email' | 'dob' | 'school' | 'joined' | 'left_on';
  const field = (key: TextKey, label: string, type = 'text', placeholder = '') => (
    <label className="block"><span className={labelCls}>{label}</span><input type={type} className={inputCls} placeholder={placeholder} value={f[key] ?? ''} onChange={(e) => set({ [key]: e.target.value })} /></label>
  );
  if (done) return <AdmissionDone w={done} onClose={() => { onClose(); router.refresh(); }} />;
  return (
    <Modal wide title={f.id ? `Edit ${initial.name}` : 'New admission'} onClose={onClose} footer={<button className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Saving…' : f.id ? 'Save changes' : 'Take admission'}</button>}>
      {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
      {err.includes('already a student') && <label className="mb-3 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={again} onChange={(e) => setAgain(e.target.checked)} /> Add anyway</label>}
      <div className="grid sm:grid-cols-2 gap-3">
        {field('name', 'Student name *')}{field('phone', 'Student phone', 'tel')}
        {field('guardian_name', 'Parent / guardian name')}{field('guardian_phone', 'Parent phone (WhatsApp)', 'tel')}
        <BatchSelect label="Batch" blank="Not decided" batches={batches} value={batch} onChange={(v, o) => { setBatch(v); if (o?.rate && (!fee.fee || Number(fee.fee) === feeOf(batch))) setFee(withFee(fee, String(o.rate))); }} />
        <ShiftSelect batches={batches} batch={batch} value={f.shift ?? ''} onChange={(shift) => set({ shift })} />
        {field('joined', 'Joining date', 'date')}
        <ListSelect free list="targets" label="Target exam and year" placeholder="CLAT 2028" value={f.target ?? ''} onChange={(target) => set({ target })} />{field('school', 'School / class', 'text', 'DAV, class 12')}
        {field('dob', 'Date of birth', 'date')}{field('email', 'Email (for the app login)', 'email')}
        {f.id && f.status !== 'pending' && <label className="block"><span className={labelCls}>Status</span><select className={inputCls} value={f.status} onChange={(e) => set({ status: e.target.value })}>{STUDENT_STATUSES.filter((s) => s.value !== 'pending').map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>}
        {f.id && f.status !== 'active' && f.status !== 'pending' && field('left_on', 'Last day', 'date')}
        <label className="block sm:col-span-2"><span className={labelCls}>Address</span><textarea rows={2} className={inputCls} value={f.address ?? ''} onChange={(e) => set({ address: e.target.value })} /></label>
        <label className="block sm:col-span-2"><span className={labelCls}>Notes</span><textarea rows={2} className={inputCls} value={f.notes ?? ''} onChange={(e) => set({ notes: e.target.value })} /></label>
      </div>
      {!f.id && billing && <FeeFields batch={batch} value={fee} onChange={setFee} billed={f.billed} />}
    </Modal>
  );
}
