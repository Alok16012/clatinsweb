'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { btnPrimary, btnSecondary, inputCls } from '@/components/admin/AdminUI';
import { adminApi } from '@/lib/adminApi';
import { fmtDate, todayISO } from '@/lib/crm';
import { ATTENDANCE, type Attendance, type AttendanceStatus, type StaffName } from '@/lib/office';

type Row = Omit<Attendance, 'date' | 'status'> & { status: AttendanceStatus | '' };
const blank = (member_id: number): Row => ({ member_id, status: '', in_time: '', out_time: '', note: '', classes: 0, online: 0 });

export default function DayForm({ staff, records, date }: { staff: StaffName[]; records: Attendance[]; date: string }) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(() => staff.map((m) => records.find((r) => r.member_id === m.id) ?? blank(m.id)));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const change = (next: Row[]) => { setRows(next); setDirty(true); setMsg(null); };
  const set = (id: number, patch: Partial<Row>) => change(rows.map((r) => (r.member_id === id ? { ...r, ...patch } : r)));
  const fill = (status: AttendanceStatus) => change(rows.map((r) => (r.status ? r : { ...r, status })));
  const go = (to: string) => { if (to && (!dirty || confirm('Leave without saving this day?'))) router.push(`/admin/crm/attendance?date=${to}`); };
  const move = (n: number) => go(new Date(Date.parse(`${date}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10));

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function save() {
    setBusy(true); setMsg(null);
    try { await adminApi('/api/admin/crm/attendance', 'PUT', { date, records: rows }); setDirty(false); setMsg({ ok: true, text: `Attendance saved for ${fmtDate(date)}` }); router.refresh(); }
    catch (e) { setMsg({ ok: false, text: (e as Error).message }); } finally { setBusy(false); }
  }
  const left = rows.filter((r) => !r.status).length;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <button className={btnSecondary} onClick={() => move(-1)} aria-label="Previous day">←</button>
        <input type="date" aria-label="Date" className={`${inputCls} !w-auto`} max={todayISO()} value={date} onChange={(e) => go(e.target.value)} />
        <button className={btnSecondary} onClick={() => move(1)} disabled={date >= todayISO()} aria-label="Next day">→</button>
        <span className="text-sm font-semibold text-[#07133B]">{new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' })}</span>
        <span className="flex-1" />
        <button className={btnSecondary} onClick={() => fill('present')} disabled={!left}>Mark the rest present</button>
        <button className={btnSecondary} onClick={() => fill('holiday')} disabled={!left}>Mark the rest holiday</button>
      </div>
      <div className="bg-white rounded-2xl border border-[#E5E9F2] divide-y divide-gray-100">
        {staff.map((m) => {
          const r = rows.find((x) => x.member_id === m.id) ?? blank(m.id);
          const came = r.status === 'present' || r.status === 'half';
          return (
            <div key={m.id} className="px-4 py-3 flex flex-col lg:flex-row lg:items-center gap-3">
              <div className="lg:w-40 shrink-0"><div className="font-semibold text-gray-900">{m.name}</div><div className="text-xs text-gray-500">{m.designation}</div></div>
              <div className="flex flex-wrap lg:flex-nowrap lg:shrink-0 gap-1.5" role="group" aria-label={`Attendance of ${m.name}`}>
                {ATTENDANCE.map((s) => (
                  <button key={s.value} type="button" aria-pressed={r.status === s.value} onClick={() => set(m.id, r.status === s.value ? { status: '', classes: 0 } : { status: s.value })} className="px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap"
                    style={r.status === s.value ? { background: s.color, color: '#fff', border: `1px solid ${s.color}` } : { background: '#fff', color: '#374151', border: '1px solid #E5E7EB' }}>{s.label}</button>
                ))}
              </div>
              <div className="flex flex-1 flex-wrap gap-2 items-center">
                {came && <><input type="time" aria-label={`${m.name} came at`} className={`${inputCls} !w-32`} value={r.in_time} onChange={(e) => set(m.id, { in_time: e.target.value })} /><span className="text-xs text-gray-500">to</span><input type="time" aria-label={`${m.name} left at`} className={`${inputCls} !w-32`} value={r.out_time} onChange={(e) => set(m.id, { out_time: e.target.value })} /></>}
                {(m.per_class || r.classes > 0) && <label className="flex items-center gap-2 text-xs font-semibold text-[#07133B]">Offline classes<input type="number" min={0} max={20} className={`${inputCls} !w-20`} value={r.classes || ''} placeholder="0" onChange={(e) => { const classes = Math.max(0, Math.min(20, Math.floor(Number(e.target.value)) || 0)); set(m.id, { classes, ...(classes && !r.status ? { status: 'present' } : {}) }); }} /></label>}
                {r.online > 0 && <span className="text-xs text-gray-600 whitespace-nowrap">{r.online} online</span>}
                <input aria-label={`Note for ${m.name}`} placeholder="Note" className={`${inputCls} flex-1 !w-auto min-w-[140px]`} value={r.note} onChange={(e) => set(m.id, { note: e.target.value })} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-4 mt-4">
        <button className={btnPrimary} onClick={save} disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save attendance'}</button>
        {msg ? <span role="status" className={`text-sm font-semibold ${msg.ok ? 'text-[#0F7A4E]' : 'text-red-600'}`}>{msg.text}</span> : <span className="text-sm text-gray-500">{left ? `${left} not marked` : 'Everyone is marked'}{dirty ? ' · not saved yet' : ''}</span>}
      </div>
    </div>
  );
}
