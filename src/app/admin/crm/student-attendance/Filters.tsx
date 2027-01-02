'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { inputCls, labelCls } from '@/components/admin/AdminUI';
import type { BatchOption } from '@/lib/places';
import { NO_SHIFT, shiftLabel } from '@/lib/students';
import { mayLeave } from './unsaved';

export type StudentOption = { id: number; name: string; roll: string; batch: string; shift: string };
export type Picked = { course: string; batch: string; shift: string; student: string };

/** Course, then its batch, then its shift; or one student by name. Every choice opens at once. `keep` is the date or month that stays. */
export default function Filters({ value, courses, batches, students, keep }: { value: Picked; courses: string[]; batches: BatchOption[]; students: StudentOption[]; keep: string }) {
  const router = useRouter();
  const [q, setQ] = useState<string | null>(null);
  const go = (to: Partial<Picked>) => {
    if (!mayLeave()) return;
    setQ(null);
    const all = Object.entries({ ...value, student: '', ...to }).filter(([, v]) => v);
    router.push(`/admin/crm/student-attendance?${new URLSearchParams(all)}${keep && `&${keep}`}`);
  };
  const inCourse = batches.filter((b) => !value.course || b.course === value.course), batch = batches.find((b) => b.key === value.batch);
  const one = students.find((s) => String(s.id) === value.student);
  const near = students.filter((s) => (!value.course || inCourse.some((b) => b.key === s.batch)) && (!value.batch || s.batch === value.batch) && (!value.shift || s.shift === value.shift));
  const typed = (q ?? '').trim().toLowerCase(), found = near.filter((s) => `${s.name} ${s.roll}`.toLowerCase().includes(typed)).slice(0, 30);

  return (
    <div className="mb-5 bg-white rounded-2xl border border-[#E5E9F2] p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <label><span className={labelCls}>1. Course</span><select className={inputCls} value={value.course} onChange={(e) => go({ course: e.target.value, batch: '', shift: '' })}><option value="">All courses</option>{courses.map((c) => <option key={c}>{c}</option>)}</select></label>
      <label><span className={labelCls}>2. Batch</span><select className={inputCls} value={value.batch} onChange={(e) => go({ course: batches.find((b) => b.key === e.target.value)?.course ?? value.course, batch: e.target.value, shift: '' })}><option value="">All batches</option>{inCourse.map((b) => <option key={b.key} value={b.key}>{b.name}</option>)}</select></label>
      <label><span className={labelCls}>3. Shift</span><select className={inputCls} disabled={!batch?.shifts.length} value={value.shift} onChange={(e) => go({ shift: e.target.value })}><option value="">{!batch ? 'Choose a batch first' : batch.shifts.length ? 'All shifts' : 'No shifts in this batch'}</option>{batch?.shifts.map((s) => <option key={s.id} value={s.id}>{shiftLabel(s)}</option>)}{!!batch?.shifts.length && <option value={NO_SHIFT}>Without a shift</option>}</select></label>
      <div className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setQ(null); }}>
        <label><span className={labelCls}>Or one student, 30 days</span><input className={inputCls} placeholder="Type a name or roll no." value={q ?? (one ? `${one.name} (${one.roll})` : '')} onFocus={() => setQ('')} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setQ(null); if (e.key === 'Enter' && typed && found[0]) go({ student: String(found[0].id) }); }} /></label>
        {q !== null && (
          <ul className="absolute z-20 left-0 right-0 mt-1 max-h-64 overflow-y-auto rounded-xl border border-[#E5E9F2] bg-white shadow-lg py-1">
            {one && !typed && <li><button type="button" className="w-full px-3 py-2 text-left text-sm font-semibold text-[#0056D2] hover:bg-[#F2F6FF]" onClick={() => go({})}>Close {one.name}</button></li>}
            {found.map((s) => <li key={s.id}><button type="button" className="w-full px-3 py-2 text-left text-sm hover:bg-[#F2F6FF]" onClick={() => go({ student: String(s.id) })}><span className="font-semibold text-gray-900">{s.name}</span> <span className="text-xs text-gray-500">{s.roll}</span><span className="block text-xs text-gray-500">{batches.find((b) => b.key === s.batch)?.name ?? 'No batch'}</span></button></li>)}
            {!found.length && <li className="px-3 py-2 text-sm text-gray-500">No student matches{value.course ? ' in this selection' : ''}.</li>}
          </ul>
        )}
      </div>
    </div>
  );
}
