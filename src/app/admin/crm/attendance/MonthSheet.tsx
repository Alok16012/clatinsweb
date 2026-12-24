'use client';
import { useRouter } from 'next/navigation';
import PrintButton from '@/components/crm/PrintButton';
import { btnSecondary, inputCls } from '@/components/admin/AdminUI';
import { todayISO } from '@/lib/crm';
import { downloadCsv } from '@/lib/csv';
import { addMonths, ATTENDANCE, monthDays, monthLabel, monthSummary, type Attendance, type StaffName } from '@/lib/office';

export default function MonthSheet({ staff, records, month }: { staff: StaffName[]; records: Attendance[]; month: string }) {
  const router = useRouter();
  const days = monthDays(month);
  const thisMonth = todayISO().slice(0, 7);
  const go = (m: string) => m && router.push(`/admin/crm/attendance?month=${m}`);
  const rows = staff.map((m) => ({ m, s: monthSummary(m, month, records) }));
  const meta = (v?: string) => ATTENDANCE.find((a) => a.value === v);
  const exportCsv = () => downloadCsv(`attendance-${month}`, ['Name', 'Role', ...days.map((d) => d.slice(8)), ...ATTENDANCE.map((a) => a.label), 'Not marked'],
    rows.map(({ m, s }) => [m.name, m.designation, ...days.map((d) => meta(s.byDate.get(d)?.status)?.short ?? ''), ...ATTENDANCE.map((a) => s[a.value]), s.notMarked]));

  return (
    <div>
      <div className="print:hidden flex flex-wrap items-center gap-2 mb-4">
        <button className={btnSecondary} onClick={() => go(addMonths(month, -1))} aria-label="Previous month">←</button>
        <input type="month" aria-label="Month" className={`${inputCls} !w-auto`} max={thisMonth} value={month} onChange={(e) => go(e.target.value)} />
        <button className={btnSecondary} onClick={() => go(addMonths(month, 1))} disabled={month >= thisMonth} aria-label="Next month">→</button>
        <span className="flex-1" />
        <button className={btnSecondary} onClick={exportCsv}>Export CSV</button><PrintButton />
      </div>
      <h2 className="font-bold text-[#07133B] mb-3">{monthLabel(month)}</h2>
      <div className="bg-white rounded-2xl border border-[#E5E9F2] overflow-x-auto print:border-0 print:overflow-visible">
        <table className="text-xs w-full border-collapse">
          <thead><tr className="text-gray-500 border-b border-gray-100">
            <th className="text-left px-3 py-2 sticky left-0 bg-white">Name</th>
            {days.map((d) => { const sunday = new Date(`${d}T00:00:00Z`).getUTCDay() === 0; return <th key={d} className="px-0.5 py-2 text-center font-semibold min-w-[22px] print:min-w-0" style={sunday ? { color: '#B42318' } : undefined}>{Number(d.slice(8))}</th>; })}
            {ATTENDANCE.map((a) => <th key={a.value} title={a.label} className="px-1 text-center" style={{ color: a.color }}>{a.short}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-gray-50">
            {rows.map(({ m, s }) => (
              <tr key={m.id}>
                <td className="px-3 py-2 font-semibold text-gray-900 whitespace-nowrap sticky left-0 bg-white">{m.name}</td>
                {days.map((d) => { const r = s.byDate.get(d), a = meta(r?.status); return <td key={d} className="px-0.5 text-center" title={r ? [a?.label, r.in_time && `${r.in_time} to ${r.out_time || '?'}`, r.note].filter(Boolean).join(' · ') : undefined}>{a ? <span className="inline-block w-[21px] rounded py-0.5 font-bold text-[10px] print:w-auto" style={{ color: a.color, background: a.bg }}>{a.short}</span> : <span className="text-gray-300">·</span>}</td>; })}
                {ATTENDANCE.map((a) => <td key={a.value} className="px-1 text-center font-bold">{s[a.value]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-gray-500">{ATTENDANCE.map((a) => `${a.short} = ${a.label}`).join(', ')}. A dot means not marked.</p>
    </div>
  );
}
