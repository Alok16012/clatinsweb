'use client';
import { useState } from 'react';
import Link from 'next/link';
import { btnGhost, btnPrimary, inputCls, labelCls, Panel } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import { adminApi } from '@/lib/adminApi';
import type { Subject, SubjectsData } from '@/lib/syllabus';

type Draft = Omit<Subject, 'id'> & { id: string | null };

export default function SubjectsClient({ initial }: { initial: SubjectsData }) {
  const [{ subjects, courses }, setData] = useState(initial);
  const [d, setD] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const open = (x: Draft) => { setErr(''); setD(x); };
  const set = (patch: Partial<Draft>) => setD((p) => p && { ...p, ...patch });

  async function run(op: string, fields: Record<string, unknown>) {
    setBusy(true); setErr('');
    try { setData(await adminApi<SubjectsData>('/api/admin/syllabus', 'POST', { op, fields })); setD(null); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  const save = () => d && run(d.id ? 'editSubject' : 'addSubject', { subjectId: d.id, name: d.name, description: d.description, icon: d.icon, color: d.color, sortOrder: d.sort_order });
  const remove = () => d?.id && confirm(`Delete ${d.name}? Courses keep their chapters, but lose the link to this subject.`) && run('deleteSubject', { subjectId: d.id });

  return (
    <div className="space-y-6">
      <Panel title="Syllabus of each course">
        {courses.length ? (
          <ul className="divide-y divide-gray-50">{courses.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/subjects/${encodeURIComponent(c.id)}`} className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F5F8FF]">
                <span><span className="block text-sm font-semibold text-gray-900">{c.name}</span>
                  <span className="text-xs text-gray-600">{c.subjects ? [[c.subjects, 'subject'], [c.chapters, 'chapter'], [c.topics, 'topic']].map(([n, w]) => `${n} ${w}${n === 1 ? '' : 's'}`).join(' · ') : 'Nothing added yet'}</span></span>
                <span className="text-sm font-semibold text-[#0056D2] whitespace-nowrap">Open →</span>
              </Link>
            </li>
          ))}</ul>
        ) : <p className="px-5 py-8 text-center text-sm text-gray-500">No courses yet. Courses added under LMS → Courses appear here in a few minutes.</p>}
      </Panel>

      <Panel title={`Subjects (${subjects.length})`} action={<button className={btnPrimary} onClick={() => open({ id: null, name: '', description: '', icon: '📖', color: '', sort_order: 0 })}>+ Add subject</button>}>
        {subjects.length ? (
          <ul className="divide-y divide-gray-50">{subjects.map((s) => (
            <li key={s.id} className="px-5 py-3 flex items-center gap-3">
              <span className="text-2xl" aria-hidden>{s.icon}</span>
              <span className="flex-1 min-w-0"><span className="block text-sm font-semibold text-gray-900">{s.name}</span>{s.description && <span className="block text-xs text-gray-600">{s.description}</span>}</span>
              <button className={btnGhost} aria-label={`Edit ${s.name}`} onClick={() => open(s)}>Edit</button>
            </li>
          ))}</ul>
        ) : <p className="px-5 py-8 text-center text-sm text-gray-500">No subjects yet.</p>}
      </Panel>

      {d && (
        <Modal title={d.id ? `Edit ${d.name}` : 'Add subject'} onClose={() => setD(null)} footer={<>{d.id && <button className="mr-auto text-sm font-semibold text-red-600 hover:underline" disabled={busy} onClick={remove}>Delete</button>}<button className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button></>}>
          {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
          <div className="grid grid-cols-2 gap-3">
            <label className="col-span-2"><span className={labelCls}>Name *</span><input className={inputCls} placeholder="English Language" value={d.name} onChange={(e) => set({ name: e.target.value })} /></label>
            <label className="col-span-2"><span className={labelCls}>Description</span><textarea rows={2} className={inputCls} value={d.description} onChange={(e) => set({ description: e.target.value })} /></label>
            <label><span className={labelCls}>Icon</span><input maxLength={4} className={inputCls} value={d.icon} onChange={(e) => set({ icon: e.target.value })} /></label>
            {d.id && <label><span className={labelCls}>Place in the list</span><input type="number" className={inputCls} value={d.sort_order} onChange={(e) => set({ sort_order: Number(e.target.value) })} /></label>}
          </div>
        </Modal>
      )}
    </div>
  );
}
