'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge, btnGhost, btnPrimary, btnSecondary, inputCls, labelCls, Panel } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import ListSelect from '@/components/crm/ListSelect';
import ModeTabs, { ModeBadge } from '@/components/crm/ModeTabs';
import PlaceFilter from '@/components/crm/PlaceFilter';
import { ALL_TESTS, offlineIn, onlineIn, TestFilters, testPlace, timeOf } from '@/components/crm/TestParts';
import { adminApi } from '@/lib/adminApi';
import { fmtDate } from '@/lib/crm';
import type { AppTest } from '@/lib/lmsStudents';
import { placeNames, type BatchOption, type Place } from '@/lib/places';
import { CLAT_SECTIONS, maxMarks, testState, type Mode, type OfflineTest, type TestState } from '@/lib/students';
import type { TestRow } from '@/lib/testBook';

type Draft = Pick<OfflineTest, 'name' | 'date' | 'subject' | 'start_time' | 'end_time' | 'sections'> & { id: number | null; taken: number; place: Place; mock: boolean };

export default function TestsClient({ tests, app, options, now, admin }: { tests: TestRow[]; app: AppTest[]; options: BatchOption[]; now: string; admin: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('all');
  const [f, setF] = useState(ALL_TESTS);
  const [d, setD] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const open = (x: Draft) => { setErr(''); setD(x); };
  const set = (patch: Partial<Draft>) => setD((p) => p && { ...p, ...patch });
  const edit = (t: TestRow) => open({ id: t.id, taken: t.taken, name: t.name, date: t.date, subject: t.subject, start_time: t.start_time, end_time: t.end_time, sections: t.sections, place: testPlace(t), mock: !t.subject });

  const offline = tests.filter((t) => offlineIn(t, f)), online = app.filter((t) => onlineIn(t, f));
  const at = (s: TestState) => (mode === 'online' ? [] : offline.filter((t) => testState(t, now) === s)).sort((a, b) => (s === 'finished' ? -1 : 1) * `${a.date}${a.start_time}`.localeCompare(`${b.date}${b.start_time}`));
  const open_now = mode === 'offline' ? [] : online, ongoing = at('ongoing'), upcoming = at('upcoming'), finished = at('finished');

  async function run(fn: () => Promise<unknown>) {
    setBusy(true); setErr('');
    try { await fn(); setD(null); router.refresh(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  const save = () => d && run(async () => {
    if (!d.mock && !d.subject) throw new Error('Choose the subject, or make it a mock test');
    const { place, mock, taken, ...rest } = d; void taken;
    await adminApi(d.id ? `/api/admin/crm/tests/${d.id}` : '/api/admin/crm/tests', d.id ? 'PUT' : 'POST', { ...rest, subject: mock ? '' : d.subject, course: place.course, batch_name: options.find((o) => o.key === place.batch)?.name ?? '', shift: place.shift });
  });
  const remove = () => d?.id && confirm(`Delete ${d.name}${d.taken ? ` and the marks of ${d.taken} students` : ''}? This cannot be undone.`) && run(() => adminApi(`/api/admin/crm/tests/${d.id}`, 'DELETE'));

  const row = (t: TestRow, state: TestState) => { const n = placeNames(options, testPlace(t)); return (
    <li key={t.id} className="px-5 py-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      <span className="w-36 shrink-0"><b className="block text-gray-900">{fmtDate(t.date)}</b><span className="text-xs text-gray-600">{timeOf(t) || 'Time not set'}</span></span>
      <span className="flex-1 min-w-[14rem]"><span className="font-semibold text-gray-900">{t.name}</span> <Badge label={t.subject || 'Mock test'} color="#0056D2" bg="#E7EEFF" /> <ModeBadge online={false} offline />
        <span className="block text-xs text-gray-600">{[n.course || 'All courses', n.batch || 'All batches', n.shift || (n.batch ? 'All shifts' : ''), `out of ${maxMarks(t)}`].filter(Boolean).join(' · ')}</span></span>
      <span className="whitespace-nowrap">{state !== 'upcoming' && <Link className={btnGhost} href={`/admin/crm/tests/${t.id}`}>{t.taken ? `Marks (${t.taken})` : 'Enter marks'}</Link>}<button className={btnGhost} onClick={() => edit(t)}>Edit</button></span>
    </li>); };
  const none = (text: string) => <p className="px-5 py-8 text-center text-sm text-gray-500">{text}</p>;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3"><ModeTabs value={mode} onChange={setMode} />
        <button className={btnPrimary} onClick={() => open({ id: null, taken: 0, name: '', date: now.slice(0, 10), subject: '', start_time: '', end_time: '', place: f.place, mock: true, sections: CLAT_SECTIONS })}>+ Create offline test</button></div>
      <TestFilters options={options} value={f} onChange={setF} />
      <div className="space-y-5">
        <Panel title={`Ongoing (${ongoing.length + open_now.length})`}>
          {!ongoing.length && !open_now.length ? none('No test is going on now.') : <ul className="divide-y divide-gray-50">{ongoing.map((t) => row(t, 'ongoing'))}{open_now.map((t) => (
            <li key={t.id} className="px-5 py-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm"><span className="w-36 shrink-0 text-xs text-gray-600">Open in the app</span>
              <span className="flex-1 min-w-[14rem]"><span className="font-semibold text-gray-900">{t.name}</span> <ModeBadge online offline={false} /><span className="block text-xs text-gray-600">{[t.course || 'Everyone', `out of ${t.max}`, `${t.taken} taken so far`].join(' · ')}</span></span>
              <Link className={btnGhost} href={`/admin/crm/tests/app/${t.id}`}>Results</Link></li>))}</ul>}
        </Panel>
        <Panel title={`Upcoming (${upcoming.length})`}>{upcoming.length ? <ul className="divide-y divide-gray-50">{upcoming.map((t) => row(t, 'upcoming'))}</ul> : none(mode === 'online' ? 'Tests in the app have no date. They open as soon as they are published there.' : 'No test is planned.')}</Panel>
        {finished.length > 0 && <details className="bg-white rounded-2xl border border-[#E5E9F2]"><summary className="px-5 py-3.5 cursor-pointer font-bold text-[#07133B]">Finished ({finished.length})</summary><ul className="divide-y divide-gray-50 border-t border-[#E5E9F2]">{finished.slice(0, 50).map((t) => row(t, 'finished'))}</ul>{finished.length > 50 && <p className="px-5 py-3 text-xs text-gray-500">Older ones are under Results.</p>}</details>}
      </div>

      {d && (
        <Modal wide title={d.id ? `Edit ${d.name}` : 'Create offline test'} onClose={() => setD(null)} footer={<>{d.id && (admin || !d.taken) && <button className="mr-auto text-sm font-semibold text-red-600 hover:underline" disabled={busy} onClick={remove}>Delete</button>}<button className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Saving…' : d.id ? 'Save' : 'Create test'}</button></>}>
          {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
          <div className="grid sm:grid-cols-3 gap-3">
            <PlaceFilter any={false} options={options.filter((o) => !o.online || o.key === d.place.batch)} value={d.place} onChange={(place) => set({ place })} />
            <label className="sm:col-span-3"><span className={labelCls}>Test name *</span><input className={inputCls} placeholder="Weekly mock 5" value={d.name} onChange={(e) => set({ name: e.target.value })} /></label>
            <label><span className={labelCls}>Type</span><select className={inputCls} value={d.mock ? 'mock' : 'subject'} onChange={(e) => { const mock = e.target.value === 'mock'; set({ mock, ...(d.taken ? {} : { sections: mock ? CLAT_SECTIONS : [{ name: d.subject || 'Marks', max: 50 }] }) }); }}><option value="mock">Mock test</option><option value="subject">Subject test</option></select></label>
            {!d.mock && <ListSelect free list="subjects" omit={['Mock test', 'Doubt class']} label="Subject *" placeholder="English" value={d.subject} onChange={(subject) => set({ subject, ...(!d.taken && d.sections.length === 1 && (d.sections[0].name === 'Marks' || d.sections[0].name === d.subject) ? { sections: [{ ...d.sections[0], name: subject || 'Marks' }] } : {}) })} />}
            <label className="sm:col-start-1"><span className={labelCls}>Date</span><input type="date" className={inputCls} value={d.date} onChange={(e) => set({ date: e.target.value })} /></label>
            <label><span className={labelCls}>Starts at</span><input type="time" className={inputCls} value={d.start_time} onChange={(e) => set({ start_time: e.target.value })} /></label>
            <label><span className={labelCls}>Ends at</span><input type="time" className={inputCls} value={d.end_time} onChange={(e) => set({ end_time: e.target.value })} /></label>
          </div>
          <fieldset disabled={d.taken > 0} className="mt-4"><legend className={labelCls}>Sections and maximum marks (total {maxMarks(d)})</legend>
            <div className="space-y-2">{d.sections.map((s, i) => { const change = (patch: Partial<typeof s>) => set({ sections: d.sections.map((x, j) => (j === i ? { ...x, ...patch } : x)) }); return (
              <div key={i} className="grid grid-cols-[1fr_90px_32px] gap-2"><input aria-label="Section" className={inputCls} value={s.name} onChange={(e) => change({ name: e.target.value })} /><input type="number" min={0} aria-label="Maximum marks" className={inputCls} value={s.max || ''} onChange={(e) => change({ max: Number(e.target.value) })} /><button type="button" aria-label="Remove section" disabled={d.sections.length === 1} className="text-xl text-gray-400 hover:text-red-600 disabled:opacity-30" onClick={() => set({ sections: d.sections.filter((_, j) => j !== i) })}>×</button></div>
            ); })}</div>
            {d.taken > 0 ? <p className="mt-2 text-xs text-gray-500">Marks are entered, so the sections are fixed.</p> : <div className="mt-3 flex flex-wrap gap-2"><button type="button" className={btnSecondary} onClick={() => set({ sections: CLAT_SECTIONS })}>Use CLAT pattern (120)</button><button type="button" className={btnSecondary} onClick={() => set({ sections: [{ name: d.subject || 'Marks', max: 100 }] })}>One total only</button><button type="button" className={btnGhost} onClick={() => set({ sections: [...d.sections, { name: '', max: 0 }] })}>+ Section</button></div>}
          </fieldset>
        </Modal>
      )}
    </div>
  );
}
