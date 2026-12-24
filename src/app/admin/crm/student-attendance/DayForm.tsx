'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { btnPrimary, btnSecondary, inputCls } from '@/components/admin/AdminUI';
import WhatsApp from '@/components/crm/WhatsApp';
import { adminApi } from '@/lib/adminApi';
import { fmtDate, todayISO } from '@/lib/crm';
import { STUDENT_ATTENDANCE, type StudentAttendanceStatus, type StudentMark } from '@/lib/students';

type Row = { id: number; roll: string; name: string; phone: string | null };

export default function DayForm({ batchId, date, students, marks, institute, elsewhere }: { batchId: number; date: string; students: Row[]; marks: StudentMark[]; institute: string; elsewhere: number[] }) {
  const router = useRouter();
  const [state, setState] = useState<Record<number, StudentAttendanceStatus | ''>>(() => Object.fromEntries(marks.map((m) => [m.student_id, m.status])));
  const [saved, setSaved] = useState(state);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const change = (next: typeof state) => { setState(next); setDirty(true); setMsg(null); };
  const go = (to: string) => { if (to && (!dirty || confirm('Leave without saving this day?'))) router.push(`/admin/crm/student-attendance?batch=${batchId}&date=${to}`); };
  const move = (n: number) => go(new Date(Date.parse(`${date}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10));
  const rows = students.filter((s) => !elsewhere.includes(s.id));

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function save() {
    setBusy(true); setMsg(null);
    try {
      await adminApi('/api/admin/crm/student-attendance', 'PUT', { batch_id: batchId, date, records: rows.map((s) => ({ student_id: s.id, status: state[s.id] ?? '' })) });
      setSaved(state); setDirty(false); setMsg({ ok: true, text: `Attendance saved for ${fmtDate(date)}` }); router.refresh();
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); } finally { setBusy(false); }
  }
  const left = rows.filter((s) => !state[s.id]).length;
  const absent = rows.filter((s) => saved[s.id] === 'absent' && s.phone !== null);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <button className={btnSecondary} onClick={() => move(-1)} aria-label="Previous day">←</button>
        <input type="date" aria-label="Date" className={`${inputCls} !w-auto`} max={todayISO()} value={date} onChange={(e) => go(e.target.value)} />
        <button className={btnSecondary} onClick={() => move(1)} disabled={date >= todayISO()} aria-label="Next day">→</button>
        <span className="flex-1" />
        <button className={btnSecondary} disabled={!left} onClick={() => change({ ...Object.fromEntries(rows.map((s) => [s.id, 'present' as const])), ...Object.fromEntries(Object.entries(state).filter(([, v]) => v)) })}>Mark the rest present</button>
      </div>
      <div className="bg-white rounded-2xl border border-[#E5E9F2] divide-y divide-gray-100">
        {rows.map((s) => (
          <div key={s.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="flex-1 min-w-0"><span className="font-semibold text-gray-900">{s.name}</span> <span className="text-xs text-gray-500">{s.roll}</span></div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Attendance of ${s.name}`}>{STUDENT_ATTENDANCE.map((a) => { const on = state[s.id] === a.value; return <button key={a.value} type="button" aria-pressed={on} onClick={() => change({ ...state, [s.id]: on ? '' : a.value })} className="px-3 py-1.5 rounded-lg text-xs font-semibold" style={on ? { background: a.color, color: '#fff', border: `1px solid ${a.color}` } : { background: '#fff', color: '#374151', border: '1px solid #E5E7EB' }}>{a.label}</button>; })}</div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4 mt-4">
        <button className={btnPrimary} onClick={save} disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save attendance'}</button>
        {msg ? <span role="status" className={`text-sm font-semibold ${msg.ok ? 'text-[#0F7A4E]' : 'text-red-600'}`}>{msg.text}</span> : <span className="text-sm text-gray-500">{left ? `${left} not marked` : 'Everyone is marked'}{dirty ? ' · not saved yet' : ''}</span>}
      </div>
      {absent.length > 0 && !dirty && (
        <div className="mt-6 bg-white rounded-2xl border border-[#E5E9F2]"><h2 className="px-5 py-3.5 font-bold text-[#07133B] border-b border-[#E5E9F2]">Tell the parents of absent students</h2>
          <ul className="divide-y divide-gray-50">{absent.map((s) => <li key={s.id} className="px-5 py-2.5 flex items-center justify-between gap-3 text-sm"><span className="font-semibold">{s.name}</span><WhatsApp phone={s.phone ?? ''} text={`Dear Parent, ${s.name} was absent from class at ${institute} on ${fmtDate(date)}. Please let us know the reason.`} /></li>)}</ul></div>
      )}
    </div>
  );
}
