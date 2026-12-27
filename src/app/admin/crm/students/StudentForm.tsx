'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { btnPrimary, inputCls, labelCls } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import { adminApi } from '@/lib/adminApi';
import { todayISO } from '@/lib/crm';
import { STUDENT_STATUSES, type Batch, type Student } from '@/lib/students';

export type StudentDraft = Partial<Student>;

/** New admission, or editing a student. */
export default function StudentForm({ initial, batches, onClose }: { initial: StudentDraft; batches: Batch[]; onClose: () => void }) {
  const router = useRouter();
  const [f, setF] = useState<StudentDraft>({ joined: todayISO(), status: 'active', ...initial });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [again, setAgain] = useState(false);
  const set = (patch: StudentDraft) => setF((p) => ({ ...p, ...patch }));

  async function save() {
    setBusy(true); setErr('');
    try {
      const { student } = await adminApi<{ student: Student }>(f.id ? `/api/admin/crm/students/${f.id}` : '/api/admin/crm/students', f.id ? 'PATCH' : 'POST', { ...f, allow_duplicate: again });
      onClose();
      if (f.id) router.refresh(); else router.push(`/admin/crm/students/${student.id}`);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  type TextKey = 'name' | 'phone' | 'guardian_name' | 'guardian_phone' | 'email' | 'dob' | 'school' | 'target' | 'joined' | 'left_on';
  const field = (key: TextKey, label: string, type = 'text', placeholder = '') => (
    <label className="block"><span className={labelCls}>{label}</span><input type={type} className={inputCls} placeholder={placeholder} value={f[key] ?? ''} onChange={(e) => set({ [key]: e.target.value })} /></label>
  );
  return (
    <Modal wide title={f.id ? `Edit ${initial.name}` : 'New admission'} onClose={onClose} footer={<button className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Saving…' : f.id ? 'Save changes' : 'Take admission'}</button>}>
      {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
      {err.includes('already a student') && <label className="mb-3 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={again} onChange={(e) => setAgain(e.target.checked)} /> Add anyway</label>}
      <div className="grid sm:grid-cols-2 gap-3">
        {field('name', 'Student name *')}{field('phone', 'Student phone', 'tel')}
        {field('guardian_name', 'Parent / guardian name')}{field('guardian_phone', 'Parent phone (WhatsApp)', 'tel')}
        <label className="block"><span className={labelCls}>Batch</span><select className={inputCls} value={f.batch_id ?? ''} onChange={(e) => set({ batch_id: Number(e.target.value) || null })}><option value="">Not decided</option>{batches.filter((b) => b.active || b.id === f.batch_id).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        {field('joined', 'Joining date', 'date')}
        {field('target', 'Target exam and year', 'text', 'CLAT 2028')}{field('school', 'School / class', 'text', 'DAV, class 12')}
        {field('dob', 'Date of birth', 'date')}{field('email', 'Email', 'email')}
        {f.id && f.status !== 'pending' && <label className="block"><span className={labelCls}>Status</span><select className={inputCls} value={f.status} onChange={(e) => set({ status: e.target.value })}>{STUDENT_STATUSES.filter((s) => s.value !== 'pending').map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>}
        {f.id && f.status !== 'active' && f.status !== 'pending' && field('left_on', 'Last day', 'date')}
        <label className="block sm:col-span-2"><span className={labelCls}>Address</span><textarea rows={2} className={inputCls} value={f.address ?? ''} onChange={(e) => set({ address: e.target.value })} /></label>
        <label className="block sm:col-span-2"><span className={labelCls}>Notes</span><textarea rows={2} className={inputCls} value={f.notes ?? ''} onChange={(e) => set({ notes: e.target.value })} /></label>
      </div>
    </Modal>
  );
}
