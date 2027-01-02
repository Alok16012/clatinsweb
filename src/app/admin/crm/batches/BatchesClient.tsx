'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge, btnGhost, btnPrimary, btnSecondary, inputCls, labelCls, Panel } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import ListSelect from '@/components/crm/ListSelect';
import ModeTabs, { ModeBadge } from '@/components/crm/ModeTabs';
import PrintButton from '@/components/crm/PrintButton';
import { BulkButton, useBulk } from '@/components/crm/Bulk';
import { adminApi } from '@/lib/adminApi';
import { clock, DAYS, findClashes, shiftLabel, inMode, NEW_BATCH, type Batch, type BatchCard, type ClassSlot, type Mode, type Shift } from '@/lib/students';

type Draft = Omit<Batch, 'id'> & { id: number | null; site?: boolean };
const blank: Draft = { id: null, ...NEW_BATCH };
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (n) => n.toString(16).padStart(2, '0')).join('');

export default function BatchesClient({ cards, teachers }: { cards: BatchCard[]; teachers: string[] }) {
  const router = useRouter();
  const [d, setD] = useState<Draft | null>(null);
  const [mode, setMode] = useState<Mode>('all');
  const [only, setOnly] = useState(0);
  const [onlyShift, setOnlyShift] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const open = (x: Draft) => { setErr(''); setD(x); };
  const set = (patch: Partial<Draft>) => setD((p) => p && { ...p, ...patch });
  const setSlot = (i: number, patch: Partial<ClassSlot>) => d && set({ timetable: d.timetable.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  async function run(fn: () => Promise<unknown>) {
    setBusy(true); setErr('');
    try { await fn(); setD(null); router.refresh(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  const save = () => d && run(() => adminApi(d.id ? `/api/admin/crm/batches/${d.id}` : '/api/admin/crm/batches', d.id ? 'PUT' : 'POST', d));
  const remove = () => d?.id && confirm(d.site ? `Remove the timetable, room and seats of ${d.name}? The batch itself stays, as it is on the website.` : `Delete the batch ${d.name}? This cannot be undone.`) && run(() => adminApi(`/api/admin/crm/batches/${d.id}`, 'DELETE'));
  const addSlot = () => { if (!d) return; const last = d.timetable.at(-1); const first = d.shifts[0]; set({ timetable: [...d.timetable, last ? { ...last, day: last.day % 7 + 1 } : { day: 1, from: first?.from ?? '16:00', to: first?.to ?? '17:30', subject: '', teacher: '', ...(first ? { shift: first.id } : {}) }] }); };
  const addShift = (s: Omit<Shift, 'id'>) => d && set({ shifts: [...d.shifts, { id: newId(), ...s }] });
  /** A new timing moves the shift's classes too, except the ones with a timing of their own. */
  const setShift = (id: string, patch: Partial<Shift>) => d && set({ shifts: d.shifts.map((s) => (s.id === id ? { ...s, ...patch } : s)), timetable: d.timetable.map((c) => (c.shift === id && !c.own ? { ...c, ...(patch.from !== undefined && { from: patch.from }), ...(patch.to !== undefined && { to: patch.to }) } : c)) });
  const dropShift = (id: string) => d && set({ shifts: d.shifts.filter((s) => s.id !== id), timetable: d.timetable.map(({ shift, own, ...c }) => (shift === id ? c : { ...c, ...(shift && { shift }), ...(own && { own }) })) });
  const pickShift = (i: number, id: string) => { const s = d?.shifts.find((x) => x.id === id); setSlot(i, s ? { shift: s.id, own: false, from: s.from, to: s.to } : { shift: undefined, own: undefined }); };
  const weekOf = (s: Shift) => d && set({ timetable: [...d.timetable, ...[1, 2, 3, 4, 5, 6].filter((day) => !d.timetable.some((c) => c.shift === s.id && c.day === day)).map((day) => ({ day, from: s.from, to: s.to, subject: '', teacher: '', shift: s.id }))] });
  // Shifts already made for other batches can be used here with one click.
  const ready = d ? [...new Map(cards.flatMap((b) => b.shifts).map((s) => [`${s.name.toLowerCase()}|${s.from}|${s.to}`, s])).values()].filter((s) => !d.shifts.some((x) => x.name.trim().toLowerCase() === s.name.toLowerCase())) : [];
  const count = (m: Mode) => cards.filter((b) => inMode({ online: b.online, offline: !b.online }, m)).length;
  const shown = cards.filter((b) => inMode({ online: b.online, offline: !b.online }, mode));
  const bulk = useBulk(shown, (b) => b.id, (b) => b.name);
  const mark = (active: boolean) => bulk.each(active ? 'marked running' : 'marked finished', (b) => adminApi(`/api/admin/crm/batches/${b.id}`, 'PUT', { ...b, active }), 1);
  const batches = shown.flatMap((b) => (b.id === null ? [] : [{ ...b, id: b.id }]));
  const running = batches.filter((b) => b.active), clashes = findClashes(batches);
  const slots = running.filter((b) => !only || b.id === only).flatMap((b) => b.timetable.map((c) => ({ ...c, batch: b.name, room: b.room, in: b.shifts.find((s) => s.id === c.shift)?.name ?? '' }))).filter((c) => !only || !onlyShift || c.shift === onlyShift).sort((a, b) => a.from.localeCompare(b.from));

  return (
    <div className="space-y-6">
      <div className="print:hidden flex flex-wrap items-center gap-3"><ModeTabs value={mode} onChange={(m) => { setMode(m); setOnly(0); }} counts={{ all: count('all'), offline: count('offline'), online: count('online') }} /><button className={btnSecondary} onClick={() => open(blank)}>+ Extra batch</button></div>
      {clashes.length > 0 && <div className="print:hidden rounded-xl px-4 py-3 text-sm" style={{ background: '#FDF0DC', color: '#7A3A0C' }}>{clashes.map((c) => <p key={c}>{c}</p>)}</div>}
      <div className="print:hidden"><label className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-gray-700">{bulk.allBox} Select all</label>{bulk.bar(<>
        <BulkButton onClick={() => mark(true)}>Mark running</BulkButton><BulkButton onClick={() => confirm(`Mark ${bulk.names()} as finished?`) && mark(false)}>Mark finished</BulkButton>
        <BulkButton danger onClick={() => confirm(`Delete ${bulk.names()}? For website batches only the timetable, room and seats go. Batches with students are kept.`) && bulk.each('deleted', (b) => adminApi(`/api/admin/crm/batches/${b.id}`, 'DELETE'), 1)}>Delete</BulkButton>
      </>)}</div>
      <div className="print:hidden grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {shown.length === 0 && <p className="sm:col-span-2 lg:col-span-3 bg-white rounded-2xl border border-[#E5E9F2] px-5 py-12 text-center text-sm text-gray-500">No batches yet. Add the first one, then put students in it.</p>}
        {shown.map((b) => { const n = b.students, full = b.capacity > 0 && n >= b.capacity; return (
          <div key={b.name} className="bg-white rounded-2xl border border-[#E5E9F2] p-5 flex flex-col">
            <div className="flex items-start justify-between gap-2"><h2 className="font-bold text-[#07133B] flex items-start gap-2">{b.id !== null && <span>{bulk.box(b)}</span>}{b.name}</h2>{!b.active ? <Badge label="Finished" color="#6B7280" bg="#F3F4F6" /> : full && <Badge label="Full" color="#B42318" bg="#FEE4E2" />}</div>
            <p className="text-xs text-gray-500 mt-0.5">{[b.hint, b.room && `Room ${b.room}`].filter(Boolean).join(' · ') || ' '}</p><div className="mt-2 flex gap-1"><ModeBadge online={b.online} offline={!b.online} />{b.site && <Badge label="From website" color="#0056D2" bg="#E7EEFF" />}</div>
            <p className="mt-3 text-2xl font-bold" style={{ color: full ? '#B42318' : '#0056D2' }}>{n}<span className="text-sm font-medium text-gray-500">{b.capacity ? ` of ${b.capacity} seats` : n === 1 ? ' student' : ' students'}</span></p>
            {b.shifts.length > 0 && <ul className="mt-2 space-y-0.5 text-xs text-gray-700">{b.shifts.map((s) => <li key={s.id} className="flex justify-between gap-2"><span>{shiftLabel(s)}</span><b>{b.in_shift[s.id] ?? 0}</b></li>)}</ul>}
            <div className="mt-auto pt-3 flex flex-wrap items-center gap-1"><button className={b.timetable.length ? btnGhost : btnSecondary} onClick={() => open(b)}>{b.timetable.length ? 'Edit shifts & timetable' : '+ Shifts & timetable'}</button><Link className={btnGhost} href={`/admin/crm/students?batch=${encodeURIComponent(b.name)}`}>Students</Link>{b.timetable.length > 0 && <span className="ml-auto text-xs text-gray-500">{b.timetable.length} {b.timetable.length === 1 ? 'class' : 'classes'} a week</span>}</div>
          </div>
        ); })}
      </div>

      {running.some((b) => b.timetable.length) && (
        <Panel title={`Timetable${only ? `: ${running.find((b) => b.id === only)?.name}` : ''}`} action={<div className="print:hidden flex gap-2"><select aria-label="Batch" className={`${inputCls} !w-auto`} value={only} onChange={(e) => { setOnly(Number(e.target.value)); setOnlyShift(''); }}><option value={0}>All batches</option>{running.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>{!!running.find((b) => b.id === only)?.shifts.length && <select aria-label="Shift" className={`${inputCls} !w-auto`} value={onlyShift} onChange={(e) => setOnlyShift(e.target.value)}><option value="">All shifts</option>{running.find((b) => b.id === only)!.shifts.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}<PrintButton /></div>}>
          <div className="overflow-x-auto print:overflow-visible"><table className="w-full min-w-[760px] print:min-w-0 text-xs table-fixed">
            <thead><tr>{DAYS.map((x) => <th key={x} className="px-2 py-2 text-left font-semibold text-gray-500">{x}</th>)}</tr></thead>
            <tbody><tr className="align-top">{DAYS.map((x, i) => <td key={x} className="px-1.5 pb-3 space-y-1.5">{slots.filter((c) => c.day === i + 1).map((c, j) => <div key={j} className="rounded-lg p-2 bg-[#F2F6FF] border border-[#DCE6FF]"><div className="font-bold text-[#0056D2]">{clock(c.from)} – {clock(c.to)}</div><div className="font-semibold text-gray-900">{c.subject}</div><div className="text-gray-600">{[c.in && `${c.in} shift`, c.teacher, !only && c.batch, c.room && `Room ${c.room}`].filter(Boolean).join(' · ')}</div></div>)}</td>)}</tr></tbody>
          </table></div>
        </Panel>
      )}

      {d && (
        <Modal wide title={d.name && (d.id || d.site) ? d.name : 'Extra batch'} onClose={() => setD(null)} footer={<>{d.id && <button className="mr-auto text-sm font-semibold text-red-600 hover:underline" disabled={busy} onClick={remove}>{d.site ? 'Remove timetable' : 'Delete'}</button>}<button className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button></>}>
          {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
          <datalist id="batch-teachers">{teachers.map((t) => <option key={t} value={t} />)}</datalist>
          <div className="grid sm:grid-cols-2 gap-3">
            <label><span className={labelCls}>Batch name *</span><input className={inputCls} placeholder="CLAT 2028 Evening" disabled={d.site} title={d.site ? 'The name comes from the website' : undefined} value={d.name} onChange={(e) => set({ name: e.target.value })} /></label>
            {!d.site && <ListSelect free list="programs" label="Course or batch on the website" value={d.course} onChange={(course) => set({ course })} />}
            <label><span className={labelCls}>Room</span><input className={inputCls} value={d.room} onChange={(e) => set({ room: e.target.value })} /></label>
            <label><span className={labelCls}>Seats (empty = no limit)</span><input type="number" min={0} className={inputCls} value={d.capacity || ''} onChange={(e) => set({ capacity: Number(e.target.value) })} /></label>
            <label><span className={labelCls}>Starts</span><input type="date" className={inputCls} value={d.start_date} onChange={(e) => set({ start_date: e.target.value })} /></label>
            <label><span className={labelCls}>Ends</span><input type="date" className={inputCls} value={d.end_date} onChange={(e) => set({ end_date: e.target.value })} /></label>
          </div>
          <h4 className="font-bold text-sm text-[#07133B] mt-5">Shifts</h4>
          <p className="mb-2 text-xs text-gray-500">Write the timing once here. Classes and students are then put in a shift.</p>
          <div className="space-y-2">{d.shifts.map((s) => (
            <div key={s.id} className="grid grid-cols-2 sm:grid-cols-[1fr_120px_120px_auto_32px] gap-2 items-center">
              <input aria-label="Shift name" placeholder="Morning" className={`${inputCls} col-span-2 sm:col-span-1`} value={s.name} onChange={(e) => setShift(s.id, { name: e.target.value })} />
              <input type="time" aria-label="Shift starts at" className={inputCls} value={s.from} onChange={(e) => setShift(s.id, { from: e.target.value })} /><input type="time" aria-label="Shift ends at" className={inputCls} value={s.to} onChange={(e) => setShift(s.id, { to: e.target.value })} />
              <button type="button" className={btnGhost} onClick={() => weekOf(s)}>+ Classes Mon to Sat</button>
              <button type="button" aria-label={`Remove shift ${s.name}`} className="text-xl text-gray-400 hover:text-red-600" onClick={() => dropShift(s.id)}>×</button>
            </div>))}</div>
          <div className="mt-3 flex flex-wrap items-center gap-2"><button type="button" className={btnSecondary} onClick={() => { const last = d.shifts.at(-1); addShift({ name: '', from: last?.to ?? '08:00', to: last ? `${String(Math.min(23, Number(last.to.slice(0, 2)) + 2)).padStart(2, '0')}:${last.to.slice(3)}` : '10:00' }); }}>+ Add shift</button>
            {ready.slice(0, 8).map((s) => <button key={s.id} type="button" className={btnGhost} onClick={() => addShift({ name: s.name, from: s.from, to: s.to })}>+ {shiftLabel(s)}</button>)}</div>
          <h4 className="font-bold text-sm text-[#07133B] mt-5 mb-2">Weekly classes</h4>
          <div className="space-y-2">{d.timetable.map((c, i) => (
            <div key={i} className="grid grid-cols-2 sm:grid-cols-[120px_110px_110px_1fr_1fr_32px] gap-2 items-center border-t border-gray-100 pt-2 sm:border-0 sm:pt-0">
              <select aria-label="Day" className={inputCls} value={c.day} onChange={(e) => setSlot(i, { day: Number(e.target.value) })}>{DAYS.map((x, n) => <option key={x} value={n + 1}>{x}</option>)}</select>
              {d.shifts.length > 0 && <div className="sm:col-span-2"><select aria-label="Shift" className={inputCls} value={c.shift ? `${c.shift}${c.own ? '+' : ''}` : ''} onChange={(e) => { const id = e.target.value.replace('+', ''); if (e.target.value.endsWith('+')) setSlot(i, { shift: id, own: true }); else pickShift(i, id); }}>
                {d.shifts.map((s) => <option key={s.id} value={s.id}>{s.name || 'New shift'}, {clock(s.from || '00:00')} – {clock(s.to || '00:00')}</option>)}{d.shifts.map((s) => <option key={`${s.id}+`} value={`${s.id}+`}>{s.name || 'New shift'}, other time</option>)}<option value="">No shift, own time</option></select></div>}
              {(!d.shifts.length || !c.shift || c.own) && <><input type="time" aria-label="Starts at" className={`${inputCls} ${d.shifts.length ? 'sm:col-start-2 sm:row-start-2' : ''}`} value={c.from} onChange={(e) => setSlot(i, { from: e.target.value })} /><input type="time" aria-label="Ends at" className={`${inputCls} ${d.shifts.length ? 'sm:col-start-3 sm:row-start-2' : ''}`} value={c.to} onChange={(e) => setSlot(i, { to: e.target.value })} /></>}
              <ListSelect free hideLabel list="subjects" label="Subject" placeholder="Subject" value={c.subject} onChange={(subject) => setSlot(i, { subject })} /><input list="batch-teachers" aria-label="Teacher" placeholder="Teacher" className={inputCls} value={c.teacher} onChange={(e) => setSlot(i, { teacher: e.target.value })} />
              <button type="button" aria-label="Remove class" className="text-xl text-gray-400 hover:text-red-600" onClick={() => set({ timetable: d.timetable.filter((_, j) => j !== i) })}>×</button>
            </div>))}</div>
          <button type="button" className={`${btnSecondary} mt-3`} onClick={addSlot}>+ Add class</button>
          <label className="mt-4 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={d.active} onChange={(e) => set({ active: e.target.checked })} /> Running</label>
        </Modal>
      )}
    </div>
  );
}
