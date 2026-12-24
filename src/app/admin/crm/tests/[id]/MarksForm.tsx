'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { btnPrimary, btnSecondary, StatCard } from '@/components/admin/AdminUI';
import PrintButton from '@/components/crm/PrintButton';
import WhatsApp from '@/components/crm/WhatsApp';
import { adminApi } from '@/lib/adminApi';
import { fmtDate } from '@/lib/crm';
import { downloadCsv } from '@/lib/csv';
import { maxMarks, rankOf, type OfflineTest, type TestMark } from '@/lib/students';

type Row = { id: number; roll: string; name: string; batch: string; phone: string | null };

export default function MarksForm({ test, marks, students, institute }: { test: OfflineTest; marks: TestMark[]; students: Row[]; institute: string }) {
  const router = useRouter();
  // Typed text is kept as it is, so "-" and "12." can be typed on the way to a number.
  const [text, setText] = useState<Record<number, string[]>>(() => Object.fromEntries(marks.map((m) => [m.student_id, m.marks.map(String)])));
  const [saved, setSaved] = useState(marks);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const empty = test.sections.map(() => ''), max = maxMarks(test);
  const edit = (id: number, i: number, v: string) => { setText((p) => ({ ...p, [id]: (p[id] ?? empty).map((x, j) => (j === i ? v : x)) })); setDirty(true); setMsg(null); };
  const total = (id: number) => { const m = text[id] ?? empty; return m.some((x) => x.trim()) ? Math.round(m.reduce((s, x) => s + (Number(x) || 0), 0) * 100) / 100 : null; };
  const result = (id: number) => saved.find((m) => m.student_id === id);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function save() {
    const half = students.find((s) => { const m = text[s.id] ?? empty; return m.some((x) => x.trim()) && m.some((x) => !x.trim() || !Number.isFinite(Number(x))); });
    if (half) { setMsg({ ok: false, text: `${half.name}: fill every section with a number (0 if none), or leave all empty if absent` }); return; }
    setBusy(true); setMsg(null);
    try {
      const r = await adminApi<{ marks: TestMark[] }>(`/api/admin/crm/tests/${test.id}/marks`, 'PUT', { records: students.map((s) => ({ student_id: s.id, marks: total(s.id) === null ? null : text[s.id].map(Number) })) });
      setSaved(r.marks); setDirty(false); setMsg({ ok: true, text: 'Marks saved' }); router.refresh();
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); } finally { setBusy(false); }
  }
  // Best first once saved; the order stays still while typing.
  const order = [...students].sort((a, b) => (result(b.id)?.total ?? -Infinity) - (result(a.id)?.total ?? -Infinity) || a.name.localeCompare(b.name));
  const exportCsv = () => downloadCsv(`${test.name}-${test.date}`, ['Rank', 'Roll no.', 'Name', ...test.sections.map((s) => `${s.name} (${s.max})`), `Total (${max})`],
    order.map((s) => { const m = result(s.id); return [m ? rankOf(m.total, saved) : 'Absent', s.roll, s.name, ...(m ? m.marks : empty), m?.total ?? '']; }));

  return (
    <div>
      {saved.length > 0 && <div className="grid grid-cols-3 gap-4 mb-4 max-w-2xl"><StatCard label="Took the test" value={saved.length} /><StatCard label="Highest" value={Math.max(...saved.map((m) => m.total))} tone="#0F7A4E" /><StatCard label="Average" value={Math.round((saved.reduce((s, m) => s + m.total, 0) / saved.length) * 10) / 10} tone="#6D28D9" /></div>}
      <div className="print:hidden flex flex-wrap items-center gap-2 mb-4">
        <button className={btnPrimary} onClick={save} disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save marks'}</button>
        <button className={btnSecondary} onClick={exportCsv} disabled={!saved.length || dirty}>Export CSV</button>{saved.length > 0 && !dirty && <PrintButton />}
        {msg && <span role="status" className={`text-sm font-semibold ${msg.ok ? 'text-[#0F7A4E]' : 'text-red-600'}`}>{msg.text}</span>}
        {dirty && !msg && <span className="text-sm text-gray-500">Not saved yet</span>}
      </div>
      <div className="bg-white rounded-2xl border border-[#E5E9F2] overflow-x-auto print:overflow-visible">
        <table className="w-full text-sm"><thead><tr className="text-left text-xs text-gray-500 border-b border-gray-100"><th className="px-4 py-3">Rank</th><th className="px-3 py-3">Student</th>{test.sections.map((s) => <th key={s.name} className="px-2 py-3 font-semibold min-w-[90px]">{s.name}<span className="block font-normal">out of {s.max}</span></th>)}<th className="px-3 py-3 text-right">Total</th><th className="print:hidden px-4" /></tr></thead>
          <tbody className="divide-y divide-gray-50">
            {order.length === 0 && <tr><td colSpan={test.sections.length + 4} className="px-4 py-12 text-center text-gray-500">No students in this batch yet.</td></tr>}
            {order.map((s) => { const m = result(s.id), now = total(s.id); return (
              <tr key={s.id}>
                <td className="px-4 py-2 font-bold text-[#0056D2]">{m && !dirty ? rankOf(m.total, saved) : '—'}</td>
                <td className="px-3 py-2 whitespace-nowrap"><div className="font-semibold text-gray-900">{s.name}</div><div className="text-xs text-gray-500">{[s.roll, s.batch].filter(Boolean).join(' · ')}</div></td>
                {test.sections.map((sec, i) => <td key={sec.name} className="px-2 py-2"><input inputMode="decimal" aria-label={`${s.name}, ${sec.name}`} className="w-20 px-2 py-1.5 border border-[#E5E9F2] rounded-lg text-sm focus:outline-none focus:border-[#0056D2] print:border-0" value={(text[s.id] ?? empty)[i]} onChange={(e) => edit(s.id, i, e.target.value)} /></td>)}
                <td className="px-3 py-2 text-right font-bold">{now ?? <span className="font-normal text-gray-400">Absent</span>}</td>
                <td className="print:hidden px-4 py-2 text-right">{m && !dirty && s.phone !== null && <WhatsApp phone={s.phone} text={`Dear Parent, result of ${s.name} in ${test.name} (${fmtDate(test.date)}) at ${institute}: ${m.total} out of ${max}, rank ${rankOf(m.total, saved)} of ${saved.length}.${test.sections.length > 1 ? `\n${test.sections.map((x, i) => `${x.name}: ${m.marks[i]}/${x.max}`).join('\n')}` : ''}`} label="Send result" />}</td>
              </tr>); })}
          </tbody></table>
      </div>
      <p className="print:hidden mt-3 text-xs text-gray-500">Leave a student empty if absent. Marks after negative marking can be typed as they are, such as 17.75.</p>
    </div>
  );
}
