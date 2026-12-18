'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { adminFetch } from '@/lib/adminFetch';
import { fmtDate, inr, statusMeta, STUDENT_STATUSES, todayISO, type Invoice, type Student } from '@/lib/crm';
import Modal from '@/components/admin/Modal';
import { Badge, btnGhost, btnPrimary, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';

type BatchOption = { slug: string; name: string; courseSlug: string; fee: string };
type Draft = Omit<Student, 'id' | 'created_at'> & { id?: number };
const blank: Draft = {
  name: '', phone: '', email: '', guardian_name: '', guardian_phone: '', city: '', current_class: '',
  course_slug: '', batch_slug: '', batch_name: '', fee_total: 0, joined_on: todayISO(), status: 'active', lead_id: null, notes: '',
};
const feeNum = (s: string) => Number(String(s).replace(/[^\d]/g, '')) || 0;

export default function StudentsClient({ initial, batches, invoices }: { initial: Student[]; batches: BatchOption[]; invoices: Invoice[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [students, setStudents] = useState(initial);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [batch, setBatch] = useState('all');
  const [editing, setEditing] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    const id = Number(params.get('student'));
    if (id) { const s = initial.find((x) => x.id === id); if (s) setEditing(s); }
  }, [params, initial]);

  const paidBy = useMemo(() => {
    const m = new Map<number, { billed: number; paid: number }>();
    for (const i of invoices) {
      if (!i.student_id || i.status === 'cancelled') continue;
      const cur = m.get(i.student_id) ?? { billed: 0, paid: 0 };
      m.set(i.student_id, { billed: cur.billed + i.total, paid: cur.paid + i.paid });
    }
    return m;
  }, [invoices]);

  const usedBatches = useMemo(() => Array.from(new Set(students.map((s) => s.batch_slug).filter(Boolean))), [students]);
  const batchName = (slug: string) => batches.find((b) => b.slug === slug)?.name ?? students.find((s) => s.batch_slug === slug)?.batch_name ?? slug;

  const shown = students.filter((s) => {
    if (status !== 'all' && s.status !== status) return false;
    if (batch !== 'all' && s.batch_slug !== batch) return false;
    if (q) {
      const t = q.toLowerCase();
      if (![s.name, s.phone, s.email, s.city, s.batch_name, s.guardian_name].some((v) => v?.toLowerCase().includes(t))) return false;
    }
    return true;
  });

  async function save() {
    if (!editing) return;
    setBusy(true); setErr('');
    try {
      const isNew = !editing.id;
      const res = await adminFetch(isNew ? '/api/admin/crm/students' : `/api/admin/crm/students/${editing.id}`, {
        method: isNew ? 'POST' : 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editing),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save');
      const s: Student = { ...data.student, fee_total: Number(data.student.fee_total) || 0 };
      setStudents((p) => (isNew ? [s, ...p] : p.map((x) => (x.id === s.id ? s : x))));
      setEditing(null);
      router.replace('/admin/lms/students', { scroll: false });
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  async function remove(s: Draft) {
    if (!s.id || !confirm(`Remove ${s.name} from students? Invoices stay as they are.`)) return;
    const res = await adminFetch(`/api/admin/crm/students/${s.id}`, { method: 'DELETE' });
    if (res.ok) { setStudents((p) => p.filter((x) => x.id !== s.id)); setEditing(null); } else alert('Could not delete');
  }

  const set = (k: keyof Draft, v: string | number) => setEditing((p) => (p ? { ...p, [k]: v } : p));

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-1 text-[#6D28D9]">LMS</p>
          <h1 className="text-2xl font-bold text-[#07133B]">Students</h1>
          <p className="text-sm text-gray-500 mt-1">Everyone enrolled in a CLATians batch — online or offline.</p>
        </div>
        <button onClick={() => { setEditing({ ...blank }); setErr(''); }} className={btnPrimary}>+ Enroll student</button>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, city…" className={`${inputCls} sm:max-w-xs`} />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} sm:max-w-[170px]`}>
          <option value="all">All statuses</option>
          {STUDENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select value={batch} onChange={(e) => setBatch(e.target.value)} className={`${inputCls} sm:max-w-[280px]`}>
          <option value="all">All batches</option>
          {usedBatches.map((b) => <option key={b} value={b}>{batchName(b)}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 overflow-x-auto">
        <table className="w-full text-sm min-w-[820px]">
          <thead>
            <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
              <th className="px-4 py-3 font-semibold">Student</th>
              <th className="px-4 py-3 font-semibold">Batch</th>
              <th className="px-4 py-3 font-semibold">Joined</th>
              <th className="px-4 py-3 font-semibold text-right">Fee</th>
              <th className="px-4 py-3 font-semibold text-right">Paid</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {shown.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-500">No students yet. Enroll one here, or convert a lead from CRM → Leads.</td></tr>}
            {shown.map((s) => {
              const money = paidBy.get(s.id);
              const paid = money?.paid ?? 0;
              return (
                <tr key={s.id} className="hover:bg-gray-50/60">
                  <td className="px-4 py-3">
                    <button onClick={() => setEditing(s)} className="font-semibold text-gray-900 hover:text-[#0056D2] text-left">{s.name}</button>
                    <div className="text-xs text-gray-500">{s.phone}{s.city ? ` · ${s.city}` : ''}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{s.batch_name || '—'}</td>
                  <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">{fmtDate(s.joined_on)}</td>
                  <td className="px-4 py-3 text-right font-semibold">{inr(s.fee_total)}</td>
                  <td className="px-4 py-3 text-right" style={{ color: paid >= s.fee_total && s.fee_total > 0 ? '#0F7A4E' : '#374151' }}>{inr(paid)}</td>
                  <td className="px-4 py-3"><Badge {...statusMeta(STUDENT_STATUSES, s.status)} /></td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <Link href={`/admin/crm/invoices/new?student=${s.id}`} className={btnGhost}>🧾 Invoice</Link>
                    <button onClick={() => setEditing(s)} className={btnGhost}>Edit</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-400 mt-2">{shown.length} of {students.length} students</p>

      {editing && (
        <Modal
          title={editing.id ? `Student · ${editing.name}` : 'Enroll student'}
          onClose={() => { setEditing(null); router.replace('/admin/lms/students', { scroll: false }); }}
          wide
          footer={<>
            {editing.id && <button onClick={() => remove(editing)} className="mr-auto text-sm font-semibold text-red-600 hover:underline">Remove</button>}
            {editing.id && <Link href={`/admin/crm/invoices/new?student=${editing.id}`} className={btnSecondary}>🧾 Create invoice</Link>}
            <button onClick={save} disabled={busy} className={btnPrimary}>{busy ? 'Saving…' : editing.id ? 'Save changes' : 'Enroll'}</button>
          </>}
        >
          {err && <p className="mb-3 text-sm text-red-600">{err}</p>}
          <div className="grid sm:grid-cols-2 gap-3">
            <div><label className={labelCls}>Student name *</label><input className={inputCls} value={editing.name} onChange={(e) => set('name', e.target.value)} /></div>
            <div><label className={labelCls}>Phone</label><input className={inputCls} value={editing.phone} onChange={(e) => set('phone', e.target.value)} /></div>
            <div><label className={labelCls}>Email</label><input className={inputCls} value={editing.email} onChange={(e) => set('email', e.target.value)} /></div>
            <div><label className={labelCls}>City</label><input className={inputCls} value={editing.city} onChange={(e) => set('city', e.target.value)} /></div>
            <div><label className={labelCls}>Parent / guardian</label><input className={inputCls} value={editing.guardian_name} onChange={(e) => set('guardian_name', e.target.value)} /></div>
            <div><label className={labelCls}>Guardian phone</label><input className={inputCls} value={editing.guardian_phone} onChange={(e) => set('guardian_phone', e.target.value)} /></div>
            <div><label className={labelCls}>Class</label>
              <select className={inputCls} value={editing.current_class} onChange={(e) => set('current_class', e.target.value)}>
                <option value="">—</option>{['Class 11', 'Class 12', 'Dropper', 'Graduate'].map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div><label className={labelCls}>Status</label>
              <select className={inputCls} value={editing.status} onChange={(e) => set('status', e.target.value)}>
                {STUDENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2"><label className={labelCls}>Batch</label>
              <select className={inputCls} value={editing.batch_slug} onChange={(e) => {
                const b = batches.find((x) => x.slug === e.target.value);
                setEditing((p) => p ? { ...p, batch_slug: b?.slug ?? '', batch_name: b?.name ?? '', course_slug: b?.courseSlug ?? '', fee_total: p.fee_total || (b ? feeNum(b.fee) : 0) } : p);
              }}>
                <option value="">Select batch…</option>
                {batches.map((b) => <option key={b.slug} value={b.slug}>{b.name} — {b.fee}</option>)}
              </select>
            </div>
            <div><label className={labelCls}>Total fee (₹)</label><input type="number" className={inputCls} value={editing.fee_total} onChange={(e) => set('fee_total', Number(e.target.value))} /></div>
            <div><label className={labelCls}>Joined on</label><input type="date" className={inputCls} value={editing.joined_on} onChange={(e) => set('joined_on', e.target.value)} /></div>
            <div className="sm:col-span-2"><label className={labelCls}>Notes</label><textarea rows={2} className={inputCls} value={editing.notes} onChange={(e) => set('notes', e.target.value)} /></div>
          </div>
        </Modal>
      )}
    </div>
  );
}
