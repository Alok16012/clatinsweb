'use client';
import { useState } from 'react';
import { btnSecondary, Panel, StatCard } from '@/components/admin/AdminUI';
import { DateRange, Pick, same } from '@/components/crm/ClassFilters';
import { fmtDate } from '@/lib/crm';
import { downloadCsv } from '@/lib/csv';
import type { AppClass } from '@/lib/lmsStudents';

/** Students in the app's live classes. The app marks a student present when they join the class. */
export default function OnlineClasses({ classes, from, to }: { classes: AppClass[]; from: string; to: string }) {
  const [f, setF] = useState({ course: '', batch: '', subject: '', teacher: '', show: '', name: '' });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const inCourse = classes.filter((c) => same(c.course, f.course));
  const held = inCourse.filter((c) => same(c.batch, f.batch) && same(c.subject, f.subject) && same(c.teacher, f.teacher));
  const marks = held.flatMap((c) => c.people.filter((p) => p.name.toLowerCase().includes(f.name.trim().toLowerCase())).map((p) => ({ ...p, c })));
  const totals = new Map<string, { name: string; held: number; attended: number }>();
  for (const p of marks) { const t = totals.get(p.id) ?? { name: p.name, held: 0, attended: 0 }; t.held++; if (p.present) t.attended++; totals.set(p.id, t); }
  const people = [...totals].map(([id, t]) => ({ id, ...t, rate: Math.round((t.attended / t.held) * 100) })).sort((a, b) => a.rate - b.rate || a.name.localeCompare(b.name));
  const came = marks.filter((p) => p.present).length, one = f.show === 'present' || f.show === 'absent', list = one ? marks.filter((p) => p.present === (f.show === 'present')) : [];
  const listed = f.show === 'low' ? people.filter((p) => p.rate < 60) : people;
  const save = () => one
    ? downloadCsv(`online-${f.show}-${from}-to-${to}`, ['Date', 'Student', 'Topic', 'Subject', 'Batch', 'Teacher', 'Status'], list.map((p) => [p.c.date, p.name, p.c.title, p.c.subject, p.c.batch, p.c.teacher, p.present ? 'Present' : 'Absent']))
    : downloadCsv(`online-attendance-${from}-to-${to}`, ['Student', 'Classes held', 'Attended', 'Percent'], listed.map((p) => [p.name, p.held, p.attended, p.rate]));
  return (
    <div>
      <div className="flex flex-wrap items-end gap-2 mb-4">
        <DateRange base="/admin/crm/student-attendance?show=online" from={from} to={to} />
        <Pick label="Course" value={f.course} onChange={(course) => setF({ ...f, course, batch: '' })} all="All courses" values={classes.map((c) => c.course)} />
        <Pick label="Batch" value={f.batch} onChange={set('batch')} all="All batches" values={inCourse.map((c) => c.batch)} />
        <Pick label="Subject" value={f.subject} onChange={set('subject')} all="All subjects" values={classes.map((c) => c.subject)} />
        <Pick label="Teacher" value={f.teacher} onChange={set('teacher')} all="All teachers" values={classes.map((c) => c.teacher)} />
        <Pick label="Show" value={f.show} onChange={set('show')} all="Every student" values={[['present', 'Present only'], ['absent', 'Absent only'], ['low', 'Below 60%']]} />
        <Pick label="Student" value={f.name} onChange={set('name')} search="Name" />
        <button className={btnSecondary} disabled={!marks.length} onClick={save}>Export CSV</button>
      </div>
      {marks.length === 0 ? <p className="bg-white rounded-2xl border border-[#E5E9F2] px-5 py-12 text-center text-sm text-gray-500">{classes.length ? 'Nothing matches these filters.' : 'No live class was held between these dates.'}</p> : <>
        <div className="grid grid-cols-3 gap-4 mb-4 max-w-2xl"><StatCard label="Classes held" value={held.length} /><StatCard label="Students" value={people.length} /><StatCard label="Attendance" value={`${Math.round((came / marks.length) * 100)}%`} tone="#0F7A4E" /></div>
        {one ? <Panel title={`${list.length} ${f.show}`}><ul className="divide-y divide-gray-50">{list.map((p) => <li key={p.c.id + p.id} className="px-5 py-2.5 flex flex-wrap items-center gap-x-3 text-sm"><span className="w-44 font-semibold text-gray-900 truncate">{p.name}</span><span className="flex-1 min-w-[12rem] text-gray-700">{p.c.title}</span><span className="text-xs text-gray-500">{[fmtDate(p.c.date), p.c.batch, p.c.teacher].filter(Boolean).join(' · ')}</span></li>)}</ul></Panel>
          : <div className="grid lg:grid-cols-2 gap-4 items-start">
            <Panel title="Classes"><div className="divide-y divide-gray-50">{held.map((c) => { const here = c.people.filter((p) => p.present), away = c.people.filter((p) => !p.present); return (
              <details key={c.id} className="px-5 py-3 text-sm"><summary className="cursor-pointer"><span className="font-semibold text-gray-900">{c.title}</span><span className="float-right font-semibold text-[#0F7A4E]">{here.length} of {c.people.length}</span><span className="block text-xs text-gray-500">{[fmtDate(c.date), c.time, c.subject, c.batch, c.teacher].filter(Boolean).join(' · ')}</span></summary>
                <p className="mt-2 text-xs text-gray-700"><b className="text-[#0F7A4E]">Present:</b> {here.map((p) => p.name).join(', ') || 'nobody'}</p><p className="mt-1 text-xs text-gray-700"><b className="text-[#B42318]">Absent:</b> {away.map((p) => p.name).join(', ') || 'nobody'}</p></details>); })}</div></Panel>
            <Panel title="Students, lowest attendance first"><ul className="divide-y divide-gray-50">{listed.map((p) => <li key={p.id} className="px-5 py-2.5 flex items-center gap-3 text-sm"><span className="flex-1 min-w-0 truncate text-gray-900">{p.name}</span><span className="text-xs text-gray-500">{p.attended} of {p.held}</span><b className="w-12 text-right" style={{ color: p.rate < 60 ? '#B42318' : '#0F7A4E' }}>{p.rate}%</b></li>)}</ul></Panel>
          </div>}
        <p className="mt-3 text-xs text-gray-500">The app marks a student present when they join the live class.</p>
      </>}
    </div>
  );
}
