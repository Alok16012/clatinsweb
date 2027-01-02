'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge, btnGhost, btnPrimary, btnSecondary, inputCls } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import { adminApi } from '@/lib/adminApi';
import { fmtDate, statusMeta, todayISO } from '@/lib/crm';
import { downloadCsv } from '@/lib/csv';
import ModeTabs, { ModeBadge } from '@/components/crm/ModeTabs';
import { BulkButton, BulkPick, useBulk } from '@/components/crm/Bulk';
import { DELETE_NOTE, DELETED, inMode, NO_SHIFT, shiftLabel, shiftOf, STUDENT_STATUSES, type Batch, type Mode, type Person } from '@/lib/students';
import StudentForm, { type StudentDraft } from './StudentForm';

const COLUMNS = ['name', 'phone', 'guardian_name', 'guardian_phone', 'batch', 'joined', 'school'] as const;
/** 5/4/2026 or 05-04-26 (day first) → 2026-04-05; anything else is left for the server to check. */
const isoDate = (v: string) => { const m = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/); return m ? `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : v; };
function parseSheet(text: string) {
  const rows = text.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split('\t').map((c) => c.trim()));
  if (/^(student )?name$/i.test(rows[0]?.[0] ?? '')) rows.shift();
  return rows.map((r) => Object.fromEntries(COLUMNS.map((c, i) => [c, c === 'joined' ? isoDate(r[i] ?? '') : r[i] ?? ''])));
}

export default function StudentsClient({ students: live, deleted, batches, billing, start, startBatch }: { students: Person[]; deleted: Person[]; batches: Batch[]; billing: boolean; start: StudentDraft | null; startBatch: string }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [mode, setMode] = useState<Mode>('all');
  const [status, setStatus] = useState(startBatch ? 'active' : 'all'); // a batch is opened to see who studies in it
  const [batch, setBatch] = useState(startBatch);
  const [shift, setShift] = useState('');
  const room = batches.find((b) => b.name === batch), shiftName = (s: Person) => batches.find((b) => b.id === s.batch_id)?.shifts.find((x) => x.id === s.shift)?.name ?? '';
  const [form, setForm] = useState<StudentDraft | null>(start);
  const [sheet, setSheet] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');
  const gone = status === DELETED.value, students = gone ? deleted : live;
  const names = [...new Set(students.flatMap((s) => s.batches))].sort();
  if (startBatch && !names.includes(startBatch)) names.unshift(startBatch);
  // With everyone shown, those who have left come after the rest.
  const wanted = status === 'all' ? [...students].sort((a, b) => Number(a.status === 'left') - Number(b.status === 'left')) : students.filter((s) => s.status === status);
  const count = (m: Mode) => wanted.filter((s) => inMode(s, m)).length;
  const kind = (s: Person) => [s.offline && 'Offline', s.online && 'Online'].filter(Boolean).join(' + ');
  const page = (s: Person) => (s.id ? `/admin/crm/students/${s.id}` : `/admin/crm/students/app/${s.app_id}`);
  const parsed = useMemo(() => parseSheet(sheet ?? ''), [sheet]);
  const shown = wanted.filter((s) => inMode(s, mode) && (!batch || (batch === '-' ? !s.batches.length : s.batches.includes(batch))) && (!shift || !room || shiftOf(room, s) === shift)
    && (!q || [s.name, s.roll, s.phone, s.email, s.guardian_name, s.guardian_phone, s.school].some((v) => v.toLowerCase().includes(q.toLowerCase()))));

  // Students who are only in the app are managed in the app's own admin.
  const bulk = useBulk(shown, (s) => s.id || null, (s) => s.name);
  const change = (action: string, value: string, said: string) => bulk.once(async () => {
    const { changed } = await adminApi<{ changed: number }>('/api/admin/crm/students/bulk', 'POST', { ids: bulk.chosen.map((s) => s.id), action, value });
    return `${changed} ${changed === 1 ? 'student' : 'students'} ${said}.`;
  });

  // Shifts belong to a batch, so they can be set when everyone ticked is in the same one.
  const chosenIn = bulk.chosen.every((s) => s.batch_id === bulk.chosen[0]?.batch_id) ? batches.find((b) => b.id === bulk.chosen[0]?.batch_id) : undefined;

  async function importRows() {
    setBusy(true); setErr('');
    try {
      const r = await adminApi<{ added: number; skipped: string[] }>('/api/admin/crm/students/import', 'POST', { rows: parsed });
      setSheet(null); setDone(`${r.added} students added.${r.skipped.length ? ` Already there, so skipped: ${r.skipped.join(', ')}.` : ''}`); router.refresh();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  const exportCsv = (list = shown) => downloadCsv(`students-${todayISO()}`, ['Roll no.', 'Name', 'Phone', 'Parent', 'Parent phone', 'Email', 'Date of birth', 'Online / offline', 'Batch', 'Shift', 'Joined', 'Status', 'Target', 'School', 'Address', 'Notes'],
    list.map((s) => [s.roll, s.name, s.phone, s.guardian_name, s.guardian_phone, s.email, s.dob, kind(s), s.batches.join(', '), shiftName(s), s.joined, statusMeta([...STUDENT_STATUSES, DELETED], s.status).label, s.target, s.school, s.address, s.notes]));

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        <button className={btnPrimary} onClick={() => setForm({})}>+ New admission</button>
        <button className={btnSecondary} onClick={() => { setSheet(''); setErr(''); }}>Add many from Excel</button>
        <button className={btnSecondary} onClick={() => exportCsv()}>Export CSV</button>
      </div>
      {done && <p role="status" className="mb-4 text-sm font-semibold text-[#0F7A4E]">{done}</p>}
      <div className="flex flex-col lg:flex-row gap-2 mb-4 lg:items-center">
        <ModeTabs value={mode} onChange={setMode} counts={{ all: count('all'), offline: count('offline'), online: count('online') }} />
        <input aria-label="Search" placeholder="Search name, roll no., phone, parent…" className={`${inputCls} sm:max-w-sm`} value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Batch" className={`${inputCls} sm:max-w-[220px]`} value={batch} onChange={(e) => { setBatch(e.target.value); setShift(''); }}><option value="">All batches</option><option value="-">Without a batch</option>{names.map((b) => <option key={b}>{b}</option>)}</select>
        {!!room?.shifts.length && <select aria-label="Shift" className={`${inputCls} sm:max-w-[220px]`} value={shift} onChange={(e) => setShift(e.target.value)}><option value="">All shifts</option>{room.shifts.map((x) => <option key={x.id} value={x.id}>{shiftLabel(x)}</option>)}<option value={NO_SHIFT}>Without a shift</option></select>}
        <select aria-label="Status" className={`${inputCls} sm:max-w-[190px]`} value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All students ({live.length})</option>{STUDENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label} ({live.filter((x) => x.status === s.value).length})</option>)}{deleted.length > 0 && <option value={DELETED.value}>Deleted ({deleted.length})</option>}</select>
      </div>
      {bulk.bar(gone ? <BulkButton onClick={() => change('restore', '', 'restored')}>Restore</BulkButton> : <>
        <BulkPick label="Move to batch" options={batches.filter((b) => b.active).map((b) => ({ value: b.name, label: b.name }))} onPick={(v) => confirm(`Move ${bulk.names()} to ${v}? Their app access moves too.`) && change('batch', v, `moved to ${v}`)} />
        {!!chosenIn?.shifts.length && <BulkPick label="Set shift" options={chosenIn.shifts.map((x) => ({ value: x.id, label: shiftLabel(x) }))} onPick={(v, l) => change('shift', v, `put in ${l}`)} />}
        <BulkPick label="Change status" options={STUDENT_STATUSES.filter((s) => s.value !== 'pending').map((s) => ({ value: s.value, label: s.label }))} onPick={(v, l) => confirm(`Mark ${bulk.names()} as ${l}?${v === 'active' ? '' : ' Their batch closes in the app.'}`) && change('status', v, `marked ${l}`)} />
        <BulkButton onClick={() => exportCsv(bulk.chosen)}>Export</BulkButton>
        <BulkButton danger onClick={() => confirm(`Delete ${bulk.names()}?\n\n${DELETE_NOTE}`) && change('delete', '', 'deleted')}>Delete</BulkButton>
      </>)}
      <div className="bg-white rounded-2xl border border-[#E5E9F2] overflow-x-auto">
        <table className="w-full text-sm min-w-[860px]">
          <thead><tr className="text-left text-xs text-gray-500 border-b border-gray-100"><th className="pl-4 w-8">{bulk.allBox}</th>{['Roll no.', 'Student', 'Parent', 'Batch', 'Joined', 'Status', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-gray-50">
            {shown.length === 0 && <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-500">{students.length ? 'No students match.' : 'No students yet. Take the first admission, or add many from Excel.'}</td></tr>}
            {shown.map((s) => (
              <tr key={s.id || s.app_id} className="hover:bg-gray-50/60">
                <td className="pl-4">{bulk.box(s)}</td>
                <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{s.roll || <span className="text-gray-500">App</span>}</td>
                <td className="px-4 py-3"><Link href={page(s)} className="font-semibold text-gray-900 hover:text-[#0056D2]">{s.name}</Link><div className="text-xs text-gray-500">{s.phone || s.email}</div><div className="mt-1"><ModeBadge {...s} /></div></td>
                <td className="px-4 py-3"><div>{s.guardian_name || '—'}</div><div className="text-xs text-gray-500">{s.guardian_phone}</div></td>
                <td className="px-4 py-3">{s.batches.join(', ') || <span className="text-[#A1450F]">Not decided</span>}{shiftName(s) && <div className="text-xs text-gray-500">{shiftName(s)} shift</div>}</td>
                <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">{fmtDate(s.joined)}</td>
                <td className="px-4 py-3"><Badge {...statusMeta([...STUDENT_STATUSES, DELETED], s.status)} />{s.status === 'left' && s.left_on && <div className="mt-1 text-xs text-gray-500 whitespace-nowrap">on {fmtDate(s.left_on)}</div>}</td>
                <td className="px-4 py-3 text-right"><Link href={page(s)} className={btnGhost}>Open</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-400 mt-2">{shown.length} of {students.length} students</p>

      {form && <StudentForm initial={form} batches={batches} billing={billing} onClose={() => { setForm(null); if (start) router.replace('/admin/crm/students', { scroll: false }); }} />}
      {sheet !== null && (
        <Modal wide title="Add many from Excel" onClose={() => setSheet(null)} footer={<button className={btnPrimary} disabled={busy || !parsed.length} onClick={importRows}>{busy ? 'Adding…' : `Add ${parsed.length} students`}</button>}>
          {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
          <p className="text-sm text-gray-600 mb-2">Keep the columns in this order in Excel or Google Sheets, then copy the rows and paste them here:</p>
          <p className="text-sm font-semibold text-[#07133B] mb-3">Name, Phone, Parent name, Parent phone, Batch, Joining date (day/month/year), School</p>
          <textarea aria-label="Rows from Excel" rows={8} className={`${inputCls} font-mono text-xs`} value={sheet} onChange={(e) => setSheet(e.target.value)} />
          {parsed.length > 0 && <p className="mt-2 text-xs text-gray-600">First row reads as: {parsed[0].name || '?'}, phone {parsed[0].phone || '–'}, parent {parsed[0].guardian_name || '–'} {parsed[0].guardian_phone}, batch {parsed[0].batch || '–'}, joined {parsed[0].joined || 'today'}.</p>}
          <p className="mt-2 text-xs text-gray-500">The batch must already exist under Batches, with the same name. Students already here are skipped.</p>
        </Modal>
      )}
    </div>
  );
}
