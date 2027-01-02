'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Badge, btnPrimary, btnSecondary } from '@/components/admin/AdminUI';
import ModeTabs, { ModeBadge } from '@/components/crm/ModeTabs';
import { ALL_TESTS, offlineIn, onlineIn, TestFilters, testPlace, timeOf } from '@/components/crm/TestParts';
import { fmtDate } from '@/lib/crm';
import { downloadCsv } from '@/lib/csv';
import type { AppTest } from '@/lib/lmsStudents';
import { placeNames, type BatchOption } from '@/lib/places';
import { maxMarks, testState, type Mode } from '@/lib/students';
import type { TestRow } from '@/lib/testBook';

/** Every test that has started, newest first, with how it went. */
export default function ResultsClient({ tests, app, options, now, start }: { tests: TestRow[]; app: AppTest[]; options: BatchOption[]; now: string; start: Mode }) {
  const [mode, setMode] = useState(start);
  const [f, setF] = useState(ALL_TESTS);
  const offline = tests.filter((t) => (t.taken > 0 || testState(t, now) !== 'upcoming') && offlineIn(t, f)), online = app.filter((t) => onlineIn(t, f));
  const rows = [
    ...(mode === 'online' ? [] : offline.map((t) => { const n = placeNames(options, testPlace(t)); return { key: `o${t.id}`, online: false, href: `/admin/crm/tests/${t.id}`, name: t.name, date: t.date, time: timeOf(t), type: t.subject || 'Mock test', course: n.course || 'All courses', batch: n.batch || 'All batches', shift: n.shift || (n.batch ? 'All shifts' : ''), max: maxMarks(t), taken: t.taken, best: t.best, average: t.average }; })),
    ...(mode === 'offline' ? [] : online.map((t) => ({ key: t.id, online: true, href: `/admin/crm/tests/app/${t.id}`, name: t.name, date: t.date, time: '', type: t.type === 'mock' ? 'Mock test' : 'Subject test', course: t.course || 'Everyone', batch: '', shift: '', max: t.max, taken: t.taken, best: t.best, average: t.average }))),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const csv = () => downloadCsv(`results-${now.slice(0, 10)}`, ['Date', 'Test', 'Type', 'Online / offline', 'Course', 'Batch', 'Shift', 'Out of', 'Students', 'Highest', 'Average'], rows.map((r) => [r.date, r.name, r.type, r.online ? 'Online' : 'Offline', r.course, r.batch, r.shift, r.max, r.taken, r.best ?? '', r.average ?? '']));
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3"><ModeTabs value={mode} onChange={setMode} counts={{ all: offline.length + online.length, offline: offline.length, online: online.length }} /><button className={btnSecondary} disabled={!rows.length} onClick={csv}>Export CSV</button></div>
      <TestFilters options={options} value={f} onChange={setF} />
      <div className="bg-white rounded-2xl border border-[#E5E9F2] overflow-x-auto">
        <table className="w-full text-sm min-w-[1040px]">
          <thead><tr className="text-left text-xs text-gray-500 border-b border-gray-100">{['Date', 'Test', 'Course', 'Batch', 'Shift', 'Out of', 'Students', 'Highest', 'Average', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-gray-50">
            {rows.length === 0 && <tr><td colSpan={10} className="px-4 py-12 text-center text-gray-500">No results here yet.</td></tr>}
            {rows.map((r) => (
              <tr key={r.key}>
                <td className="px-4 py-3 whitespace-nowrap text-gray-600">{fmtDate(r.date)}{r.time && <span className="block text-xs">{r.time}</span>}</td>
                <td className="px-4 py-3"><Link href={r.href} className="font-semibold text-gray-900 hover:text-[#0056D2]">{r.name}</Link><div className="mt-1 flex gap-1"><Badge label={r.type} color="#0056D2" bg="#E7EEFF" /><ModeBadge online={r.online} offline={!r.online} /></div></td>
                <td className="px-4 text-xs text-gray-700 max-w-[180px]">{r.course}</td><td className="px-4 text-xs text-gray-700 max-w-[180px]">{r.batch || '—'}</td><td className="px-4 text-xs text-gray-700 max-w-[150px]">{r.shift || '—'}</td>
                <td className="px-4">{r.max}</td><td className="px-4">{r.taken}</td><td className="px-4 font-semibold text-[#0F7A4E]">{r.best ?? '—'}</td><td className="px-4">{r.average ?? '—'}</td>
                <td className="px-4 text-right whitespace-nowrap"><Link className={`${r.online || r.taken ? btnSecondary : btnPrimary} !px-3 !py-1.5 !text-xs`} href={r.href}>{r.online || r.taken ? 'See results' : 'Enter marks'}</Link></td>
              </tr>))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
