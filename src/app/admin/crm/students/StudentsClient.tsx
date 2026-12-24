'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge, btnGhost, btnPrimary, btnSecondary, inputCls } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import { adminApi } from '@/lib/adminApi';
import { fmtDate, statusMeta, todayISO } from '@/lib/crm';
import { downloadCsv } from '@/lib/csv';
import { STUDENT_STATUSES, type Batch, type Student } from '@/lib/students';
import StudentForm, { type StudentDraft } from './StudentForm';

const COLUMNS = ['name', 'phone', 'guardian_name', 'guardian_phone', 'batch', 'joined', 'school'] as const;
/** 5/4/2026 or 05-04-26 (day first) → 2026-04-05; anything else is left for the server to check. */
const isoDate = (v: string) => { const m = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/); return m ? `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : v; };
function parseSheet(text: string) {
  const rows = text.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split('\t').map((c) => c.trim()));
  if (/^(student )?name$/i.test(rows[0]?.[0] ?? '')) rows.shift();
  return rows.map((r) => Object.fromEntries(COLUMNS.map((c, i) => [c, c === 'joined' ? isoDate(r[i] ?? '') : r[i] ?? ''])));
}

export default function StudentsClient({ students, batches, lead, startBatch }: { students: Student[]; batches: Batch[]; lead: StudentDraft | null; startBatch: number }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('active');
  const [batch, setBatch] = useState(startBatch);
  const [form, setForm] = useState<StudentDraft | null>(lead);
  const [sheet, setSheet] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');
  const batchName = (id: number | null) => batches.find((b) => b.id === id)?.name ?? '';
  const parsed = useMemo(() => parseSheet(sheet ?? ''), [sheet]);
  const shown = students.filter((s) => (status === 'all' || s.status === status) && (!batch || (batch === -1 ? !s.batch_id : s.batch_id === batch))
    && (!q || [s.name, s.roll, s.phone, s.guardian_name, s.guardian_phone, s.school].some((v) => v.toLowerCase().includes(q.toLowerCase()))));

  async function importRows() {
    setBusy(true); setErr('');
    try {
      const r = await adminApi<{ added: number; skipped: string[] }>('/api/admin/crm/students/import', 'POST', { rows: parsed });
      setSheet(null); setDone(`${r.added} students added.${r.skipped.length ? ` Already there, so skipped: ${r.skipped.join(', ')}.` : ''}`); router.refresh();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  const exportCsv = () => downloadCsv(`students-${todayISO()}`, ['Roll no.', 'Name', 'Phone', 'Parent', 'Parent phone', 'Email', 'Date of birth', 'Batch', 'Joined', 'Status', 'Target', 'School', 'Address', 'Notes'],
    shown.map((s) => [s.roll, s.name, s.phone, s.guardian_name, s.guardian_phone, s.email, s.dob, batchName(s.batch_id), s.joined, statusMeta(STUDENT_STATUSES, s.status).label, s.target, s.school, s.address, s.notes]));

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        <button className={btnPrimary} onClick={() => setForm({})}>+ New admission</button>
        <button className={btnSecondary} onClick={() => { setSheet(''); setErr(''); }}>Add many from Excel</button>
        <button className={btnSecondary} onClick={exportCsv}>Export CSV</button>
      </div>
      {done && <p role="status" className="mb-4 text-sm font-semibold text-[#0F7A4E]">{done}</p>}
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <input aria-label="Search" placeholder="Search name, roll no., phone, parent…" className={`${inputCls} sm:max-w-sm`} value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Batch" className={`${inputCls} sm:max-w-[220px]`} value={batch} onChange={(e) => setBatch(Number(e.target.value))}><option value={0}>All batches</option><option value={-1}>Without a batch</option>{batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
        <select aria-label="Status" className={`${inputCls} sm:max-w-[160px]`} value={status} onChange={(e) => setStatus(e.target.value)}>{STUDENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}<option value="all">Everyone</option></select>
      </div>
      <div className="bg-white rounded-2xl border border-[#E5E9F2] overflow-x-auto">
        <table className="w-full text-sm min-w-[820px]">
          <thead><tr className="text-left text-xs text-gray-500 border-b border-gray-100">{['Roll no.', 'Student', 'Parent', 'Batch', 'Joined', 'Status', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-gray-50">
            {shown.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-gray-500">{students.length ? 'No students match.' : 'No students yet. Take the first admission, or add many from Excel.'}</td></tr>}
            {shown.map((s) => (
              <tr key={s.id} className="hover:bg-gray-50/60">
                <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{s.roll}</td>
                <td className="px-4 py-3"><Link href={`/admin/crm/students/${s.id}`} className="font-semibold text-gray-900 hover:text-[#0056D2]">{s.name}</Link><div className="text-xs text-gray-500">{s.phone}</div></td>
                <td className="px-4 py-3"><div>{s.guardian_name || '—'}</div><div className="text-xs text-gray-500">{s.guardian_phone}</div></td>
                <td className="px-4 py-3">{batchName(s.batch_id) || <span className="text-[#A1450F]">Not decided</span>}</td>
                <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">{fmtDate(s.joined)}</td>
                <td className="px-4 py-3"><Badge {...statusMeta(STUDENT_STATUSES, s.status)} /></td>
                <td className="px-4 py-3 text-right"><Link href={`/admin/crm/students/${s.id}`} className={btnGhost}>Open</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-400 mt-2">{shown.length} of {students.length} students</p>

      {form && <StudentForm initial={form} batches={batches} onClose={() => { setForm(null); if (lead) router.replace('/admin/crm/students', { scroll: false }); }} />}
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
