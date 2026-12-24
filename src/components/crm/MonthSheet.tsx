'use client';
import { useRouter } from 'next/navigation';
import PrintButton from '@/components/crm/PrintButton';
import { btnSecondary, inputCls } from '@/components/admin/AdminUI';
import { todayISO } from '@/lib/crm';
import { downloadCsv } from '@/lib/csv';
import { addMonths, monthDays, monthLabel } from '@/lib/office';

type Status = { value: string; short: string; label: string; color: string; bg: string };
export type SheetPerson = { id: number; name: string; sub: string };
export type SheetMark = { id: number; date: string; status: string; tip?: string };

/** One month of attendance, a row per person. Used for staff and for students. `href` gets the month added at its end. */
export default function MonthSheet({ title, people, marks, statuses, month, href, file }: { title?: string; people: SheetPerson[]; marks: SheetMark[]; statuses: readonly Status[]; month: string; href: string; file: string }) {
  const router = useRouter();
  const days = monthDays(month);
  const thisMonth = todayISO().slice(0, 7);
  const go = (m: string) => m && router.push(href + m);
  const meta = (v?: string) => statuses.find((a) => a.value === v);
  const rows = people.map((p) => {
    const byDate = new Map(marks.filter((m) => m.id === p.id).map((m) => [m.date, m]));
    return { p, byDate, count: (v: string) => [...byDate.values()].filter((m) => m.status === v).length };
  });
  const exportCsv = () => downloadCsv(`${file}-${month}`, ['Name', '', ...days.map((d) => d.slice(8)), ...statuses.map((a) => a.label)],
    rows.map(({ p, byDate, count }) => [p.name, p.sub, ...days.map((d) => meta(byDate.get(d)?.status)?.short ?? ''), ...statuses.map((a) => count(a.value))]));

  return (
    <div>
      <div className="print:hidden flex flex-wrap items-center gap-2 mb-4">
        <button className={btnSecondary} onClick={() => go(addMonths(month, -1))} aria-label="Previous month">←</button>
        <input type="month" aria-label="Month" className={`${inputCls} !w-auto`} max={thisMonth} value={month} onChange={(e) => go(e.target.value)} />
        <button className={btnSecondary} onClick={() => go(addMonths(month, 1))} disabled={month >= thisMonth} aria-label="Next month">→</button>
        <span className="flex-1" />
        <button className={btnSecondary} onClick={exportCsv}>Export CSV</button><PrintButton />
      </div>
      <h2 className="font-bold text-[#07133B] mb-3">{[title, monthLabel(month)].filter(Boolean).join(', ')}</h2>
      <div className="bg-white rounded-2xl border border-[#E5E9F2] overflow-x-auto print:border-0 print:overflow-visible">
        <table className="text-xs w-full border-collapse">
          <thead><tr className="text-gray-500 border-b border-gray-100">
            <th className="text-left px-3 py-2 sticky left-0 bg-white">Name</th>
            {days.map((d) => { const sunday = new Date(`${d}T00:00:00Z`).getUTCDay() === 0; return <th key={d} className="px-0.5 py-2 text-center font-semibold min-w-[22px] print:min-w-0" style={sunday ? { color: '#B42318' } : undefined}>{Number(d.slice(8))}</th>; })}
            {statuses.map((a) => <th key={a.value} title={a.label} className="px-1 text-center" style={{ color: a.color }}>{a.short}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-gray-50">
            {rows.map(({ p, byDate, count }) => (
              <tr key={p.id}>
                <td className="px-3 py-2 font-semibold text-gray-900 whitespace-nowrap sticky left-0 bg-white">{p.name}</td>
                {days.map((d) => { const r = byDate.get(d), a = meta(r?.status); return <td key={d} className="px-0.5 text-center" title={r ? [a?.label, r.tip].filter(Boolean).join(' · ') : undefined}>{a ? <span className="inline-block w-[21px] rounded py-0.5 font-bold text-[10px] print:w-auto" style={{ color: a.color, background: a.bg }}>{a.short}</span> : <span className="text-gray-300">·</span>}</td>; })}
                {statuses.map((a) => <td key={a.value} className="px-1 text-center font-bold">{count(a.value)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-gray-500">{statuses.map((a) => `${a.short} = ${a.label}`).join(', ')}. A dot means not marked.</p>
    </div>
  );
}
