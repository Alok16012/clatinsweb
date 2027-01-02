'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { btnPrimary, btnSecondary } from '@/components/admin/AdminUI';
import WhatsApp from '@/components/crm/WhatsApp';
import { adminApi } from '@/lib/adminApi';
import type { AttendanceNotice } from '@/lib/appSync';
import { fmtDate } from '@/lib/crm';
import { STUDENT_ATTENDANCE, type StudentAttendanceStatus, type StudentMark } from '@/lib/students';
import { setUnsaved } from './unsaved';

/** Phone numbers are null for people who may not see them. */
type Row = { id: number; roll: string; name: string; phone: string | null; parent: string | null; shift: string; place: string };

export default function DayForm({ batchId, date, today, students, marks, institute, elsewhere }: { batchId: number; date: string; today: string; students: Row[]; marks: StudentMark[]; institute: string; elsewhere: number[] }) {
  const router = useRouter();
  const [state, setState] = useState<Record<number, StudentAttendanceStatus | ''>>(() => Object.fromEntries(marks.map((m) => [m.student_id, m.status])));
  const [saved, setSaved] = useState(state);
  const [dirty, setDirty] = useState(false);
  // An old day that is only being filled in later should not ring every phone.
  const [tell, setTell] = useState(Date.parse(today) - Date.parse(date) <= 864e5);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [notice, setNotice] = useState<AttendanceNotice | null>(null);
  const change = (next: typeof state) => { setState(next); setDirty(true); setMsg(null); setNotice(null); };
  const rows = students.filter((s) => !elsewhere.includes(s.id));

  useEffect(() => {
    setUnsaved(dirty);
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => { setUnsaved(false); window.removeEventListener('beforeunload', warn); };
  }, [dirty]);

  async function save(notify: boolean) {
    setBusy(true); setMsg(null); setNotice(null);
    try {
      const r = await adminApi<{ notice: AttendanceNotice | null }>('/api/admin/crm/student-attendance', 'PUT', { batch_id: batchId, date, notify, records: rows.map((s) => ({ student_id: s.id, status: state[s.id] ?? '' })) });
      setSaved(state); setDirty(false); setMsg({ ok: true, text: `Attendance saved for ${fmtDate(date)}` }); setNotice(r.notice); router.refresh();
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); } finally { setBusy(false); }
  }
  const left = rows.filter((s) => !state[s.id]).length;
  const marked = rows.filter((s) => saved[s.id]), absent = marked.filter((s) => saved[s.id] === 'absent'), rest = marked.filter((s) => saved[s.id] !== 'absent');
  const phones = rows.some((s) => s.phone !== null);
  const line = (s: Row) => {
    const said = STUDENT_ATTENDANCE.find((a) => a.value === saved[s.id])!, app = notice?.reached?.[s.id];
    const how = { present: 'was present in class', late: 'came late to class', absent: 'was absent from class', leave: 'was on leave' }[said.value];
    const where = `at ${institute} (${s.place}) on ${fmtDate(date)}.`, ask = said.value === 'absent' ? ' Please let us know the reason.' : '';
    return (
      <li key={s.id} className="px-5 py-2.5 flex flex-wrap items-center gap-2 text-sm"><span className="flex-1 min-w-[10rem]"><span className="font-semibold">{s.name}</span> <span className="text-xs font-semibold" style={{ color: said.color }}>{said.label}</span>
        {app && <span className="block text-xs text-gray-500">App: {app.student ? 'student told' : 'student has no login'}, {app.parents ? 'parent told' : 'no parent login'}</span>}</span>
        {s.parent && <WhatsApp phone={s.parent} label="WhatsApp parent" text={`Dear Parent, ${s.name} ${how} ${where}${ask}`} />}
        {s.phone && s.phone !== s.parent && <WhatsApp phone={s.phone} label="WhatsApp student" text={`Dear ${s.name}, you ${how.replace(/^was/, 'were')} ${where}${ask}`} />}
      </li>
    );
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-3">
        <p className="text-sm text-gray-700"><b>{rows.length}</b> {rows.length === 1 ? 'student' : 'students'}{STUDENT_ATTENDANCE.map((a) => { const n = rows.filter((s) => state[s.id] === a.value).length; return n ? <span key={a.value} className="ml-3 font-semibold" style={{ color: a.color }}>{n} {a.label}</span> : null; })}</p>
        <button className={`${btnSecondary} ml-auto`} disabled={!left} onClick={() => change({ ...Object.fromEntries(rows.map((s) => [s.id, 'present' as const])), ...Object.fromEntries(Object.entries(state).filter(([, v]) => v)) })}>Mark the rest present</button>
      </div>
      <div className="bg-white rounded-2xl border border-[#E5E9F2] divide-y divide-gray-100">
        {rows.length === 0 && <p className="px-5 py-10 text-center text-sm text-gray-500">These students were marked in another batch on this day.</p>}
        {rows.map((s) => (
          <div key={s.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="flex-1 min-w-0"><span className="font-semibold text-gray-900">{s.name}</span> <span className="text-xs text-gray-500">{[s.roll, s.shift].filter(Boolean).join(' · ')}</span></div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Attendance of ${s.name}`}>{STUDENT_ATTENDANCE.map((a) => { const on = state[s.id] === a.value; return <button key={a.value} type="button" aria-pressed={on} onClick={() => change({ ...state, [s.id]: on ? '' : a.value })} className="px-3 py-1.5 rounded-lg text-xs font-semibold" style={on ? { background: a.color, color: '#fff', border: `1px solid ${a.color}` } : { background: '#fff', color: '#374151', border: '1px solid #E5E7EB' }}>{a.label}</button>; })}</div>
          </div>
        ))}
      </div>
      <label className="mt-4 flex items-center gap-2 text-sm font-semibold text-gray-700"><input type="checkbox" checked={tell} onChange={(e) => setTell(e.target.checked)} /> Send a notification to the student and the parent in the app</label>
      <div className="flex flex-wrap items-center gap-4 mt-3">
        <button className={btnPrimary} onClick={() => save(tell)} disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save attendance'}</button>
        {!dirty && marked.length > 0 && !notice?.ok && <button className={btnSecondary} onClick={() => save(true)} disabled={busy}>Send notifications</button>}
        {msg ? <span role="status" className={`text-sm font-semibold ${msg.ok ? 'text-[#0F7A4E]' : 'text-red-600'}`}>{msg.text}</span> : <span className="text-sm text-gray-500">{left ? `${left} not marked` : 'Everyone is marked'}{dirty ? ' · not saved yet' : ''}</span>}
      </div>
      {notice && <p role="status" className={`mt-3 rounded-xl px-4 py-2.5 text-sm font-semibold ${notice.ok ? 'bg-[#E7F6EE] text-[#0F7A4E]' : 'bg-[#FEF4E8] text-[#A1450F]'}`}>{notice.text}</p>}
      {phones && !dirty && marked.length > 0 && (
        <div className="mt-6 bg-white rounded-2xl border border-[#E5E9F2]"><h2 className="px-5 py-3.5 font-bold text-[#07133B] border-b border-[#E5E9F2]">Tell them on WhatsApp</h2>
          {absent.length > 0 ? <ul className="divide-y divide-gray-50">{absent.map(line)}</ul> : <p className="px-5 py-3 text-sm text-gray-500">Nobody is absent.</p>}
          {rest.length > 0 && <details className="border-t border-gray-100"><summary className="px-5 py-3 cursor-pointer text-sm font-semibold text-[#0056D2]">Everyone else who is marked ({rest.length})</summary><ul className="divide-y divide-gray-50">{rest.map(line)}</ul></details>}</div>
      )}
    </div>
  );
}
