'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { btnSecondary, inputCls, Panel, StatCard } from '@/components/admin/AdminUI';
import { fmtDate, todayISO } from '@/lib/crm';
import { downloadCsv } from '@/lib/csv';
import type { AppClass } from '@/lib/lmsStudents';
import { addMonths, monthLabel } from '@/lib/office';

/** Live classes of one month. The app marks a student present when they join the class. */
export default function OnlineClasses({ classes, month }: { classes: AppClass[]; month: string }) {
  const router = useRouter(), now = todayISO().slice(0, 7);
  const [course, setCourse] = useState('');
  const go = (m: string) => m && router.push(`/admin/crm/student-attendance?show=online&month=${m}`);
  const courses = [...new Map(classes.map((c) => [c.course_id, c.course || 'No course'])).entries()];
  const shown = classes.filter((c) => !course || c.course_id === course);
  const totals = new Map<string, { name: string; held: number; attended: number }>();
  for (const p of shown.flatMap((c) => c.people)) { const t = totals.get(p.id) ?? { name: p.name, held: 0, attended: 0 }; t.held++; if (p.present) t.attended++; totals.set(p.id, t); }
  const people = [...totals].map(([id, t]) => ({ id, ...t, rate: Math.round((t.attended / t.held) * 100) })).sort((a, b) => a.rate - b.rate || a.name.localeCompare(b.name));
  const seats = people.reduce((n, p) => n + p.held, 0), came = people.reduce((n, p) => n + p.attended, 0);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <button className={btnSecondary} onClick={() => go(addMonths(month, -1))} aria-label="Previous month">←</button>
        <input type="month" aria-label="Month" className={`${inputCls} !w-auto`} max={now} value={month} onChange={(e) => go(e.target.value)} />
        <button className={btnSecondary} onClick={() => go(addMonths(month, 1))} disabled={month >= now} aria-label="Next month">→</button>
        <select aria-label="Course" className={`${inputCls} sm:!w-64`} value={course} onChange={(e) => setCourse(e.target.value)}><option value="">All courses</option>{courses.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
        <span className="flex-1" /><button className={btnSecondary} disabled={!people.length} onClick={() => downloadCsv(`online-attendance-${month}`, ['Student', 'Classes held', 'Attended', 'Percent'], people.map((p) => [p.name, p.held, p.attended, p.rate]))}>Export CSV</button>
      </div>
      {shown.length === 0 ? <p className="bg-white rounded-2xl border border-[#E5E9F2] px-5 py-12 text-center text-sm text-gray-500">No live class was held in {monthLabel(month)}.</p> : <>
        <div className="grid grid-cols-3 gap-4 mb-4 max-w-2xl"><StatCard label="Classes held" value={shown.length} /><StatCard label="Students" value={people.length} /><StatCard label="Attendance" value={seats ? `${Math.round((came / seats) * 100)}%` : '—'} tone="#0F7A4E" /></div>
        <div className="grid lg:grid-cols-2 gap-4 items-start">
          <Panel title="Classes"><div className="divide-y divide-gray-50">{shown.map((c) => { const here = c.people.filter((p) => p.present), away = c.people.filter((p) => !p.present); return (
            <details key={c.id} className="px-5 py-3 text-sm"><summary className="cursor-pointer"><span className="font-semibold text-gray-900">{c.title}</span><span className="float-right font-semibold text-[#0F7A4E]">{here.length} of {c.people.length}</span><span className="block text-xs text-gray-500">{[fmtDate(c.date), c.time, c.course, c.teacher].filter(Boolean).join(' · ')}</span></summary>
              <p className="mt-2 text-xs text-gray-700"><b className="text-[#0F7A4E]">Present:</b> {here.map((p) => p.name).join(', ') || 'nobody'}</p><p className="mt-1 text-xs text-gray-700"><b className="text-[#B42318]">Absent:</b> {away.map((p) => p.name).join(', ') || 'nobody'}</p></details>); })}</div></Panel>
          <Panel title="Students, lowest attendance first"><ul className="divide-y divide-gray-50">{people.map((p) => <li key={p.id} className="px-5 py-2.5 flex items-center gap-3 text-sm"><span className="flex-1 min-w-0 truncate text-gray-900">{p.name}</span><span className="text-xs text-gray-500">{p.attended} of {p.held}</span><b className="w-12 text-right" style={{ color: p.rate < 60 ? '#B42318' : '#0F7A4E' }}>{p.rate}%</b></li>)}</ul></Panel>
        </div>
        <p className="mt-3 text-xs text-gray-500">The app marks a student present when they join the live class.</p>
      </>}
    </div>
  );
}
