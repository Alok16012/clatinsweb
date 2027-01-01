'use client';
import { useState } from 'react';
import { btnSecondary, Panel, StatCard } from '@/components/admin/AdminUI';
import { DateRange, Pick, same } from '@/components/crm/ClassFilters';
import { fmtDate } from '@/lib/crm';
import { downloadCsv } from '@/lib/csv';
import type { TeacherClass } from '@/lib/lmsStudents';

const TONE = { Taken: '#0F7A4E', 'Not taken': '#B42318', Cancelled: '#6B7280' };

/** Live classes each teacher had in the app: taken, not taken or cancelled. */
export default function TeacherClasses({ classes, from, to }: { classes: TeacherClass[]; from: string; to: string }) {
  const [f, setF] = useState({ teacher: '', batch: '', subject: '', status: '' });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const rows = classes.filter((c) => same(c.teacher, f.teacher) && same(c.batch, f.batch) && same(c.subject, f.subject) && same(c.status, f.status));
  const due = rows.filter((c) => c.status !== 'Cancelled'), taken = due.filter((c) => c.status === 'Taken').length;
  const teachers = [...new Set(due.map((c) => c.teacher))].map((name) => { const mine = due.filter((c) => c.teacher === name), n = mine.filter((c) => c.status === 'Taken').length; return { name, due: mine.length, taken: n, rate: Math.round((n / mine.length) * 100) }; }).sort((a, b) => a.rate - b.rate || a.name.localeCompare(b.name));
  return (
    <div>
      <div className="flex flex-wrap items-end gap-2 mb-4">
        <DateRange base="/admin/crm/attendance?show=classes" from={from} to={to} />
        <Pick label="Teacher" value={f.teacher} onChange={set('teacher')} all="All teachers" values={classes.map((c) => c.teacher)} />
        <Pick label="Batch" value={f.batch} onChange={set('batch')} all="All batches" values={classes.map((c) => c.batch)} />
        <Pick label="Subject" value={f.subject} onChange={set('subject')} all="All subjects" values={classes.map((c) => c.subject)} />
        <Pick label="Status" value={f.status} onChange={set('status')} all="All" values={Object.keys(TONE)} />
        <button className={btnSecondary} disabled={!rows.length} onClick={() => downloadCsv(`teacher-classes-${from}-to-${to}`, ['Date', 'Time', 'Teacher', 'Topic', 'Subject', 'Batch', 'Status', 'Started', 'Ended', 'Minutes late', 'Students'], rows.map((c) => [c.date, c.time, c.teacher, c.title, c.subject, c.batch, c.status, c.started, c.ended, c.late, c.students]))}>Export CSV</button>
      </div>
      {rows.length === 0 ? <p className="bg-white rounded-2xl border border-[#E5E9F2] px-5 py-12 text-center text-sm text-gray-500">{classes.length ? 'Nothing matches these filters.' : 'No teacher had a live class between these dates.'}</p> : <>
        <div className="grid grid-cols-3 gap-4 mb-4 max-w-2xl"><StatCard label="Classes due" value={due.length} /><StatCard label="Taken" value={taken} tone="#0F7A4E" /><StatCard label="Not taken" value={due.length - taken} tone="#B42318" /></div>
        <div className="grid lg:grid-cols-[2fr_1fr] gap-4 items-start">
          <Panel title="Classes"><ul className="divide-y divide-gray-50">{rows.map((c) => (
            <li key={c.id} className="px-5 py-3 flex items-start gap-3 text-sm"><span className="flex-1 min-w-0"><span className="font-semibold text-gray-900">{c.teacher}</span><span className="block text-gray-700">{c.title}</span><span className="block text-xs text-gray-500">{[fmtDate(c.date), c.time, c.subject, c.batch].filter(Boolean).join(' · ')}</span></span>
              <span className="text-right text-xs text-gray-500"><b className="block text-sm" style={{ color: TONE[c.status] }}>{c.status}</b>{c.started && `${c.started} to ${c.ended || 'now'}`}{c.late > 5 && <span className="block text-[#B42318]">{c.late} min late</span>}{c.status === 'Taken' && <span className="block">{c.students} {c.students === 1 ? 'student' : 'students'}</span>}</span></li>))}</ul></Panel>
          <Panel title="Teachers, lowest first"><ul className="divide-y divide-gray-50">{teachers.map((t) => <li key={t.name} className="px-5 py-2.5 flex items-center gap-3 text-sm"><span className="flex-1 min-w-0 truncate text-gray-900">{t.name}</span><span className="text-xs text-gray-500">{t.taken} of {t.due}</span><b className="w-12 text-right" style={{ color: t.rate < 60 ? '#B42318' : '#0F7A4E' }}>{t.rate}%</b></li>)}</ul></Panel>
        </div>
        <p className="mt-3 text-xs text-gray-500">A teacher who takes a live class is also present that day in the daily and monthly attendance, unless they are marked by hand.</p>
      </>}
    </div>
  );
}
