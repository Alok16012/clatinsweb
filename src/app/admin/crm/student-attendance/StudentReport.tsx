'use client';
import { useRouter } from 'next/navigation';
import { Badge, btnSecondary, Panel, StatCard } from '@/components/admin/AdminUI';
import { DateRange } from '@/components/crm/ClassFilters';
import PrintButton from '@/components/crm/PrintButton';
import { fmtDate, statusMeta } from '@/lib/crm';
import { downloadCsv } from '@/lib/csv';
import { attendanceRate, DAYS, STUDENT_ATTENDANCE, type StudentAttendanceStatus } from '@/lib/students';

export type ReportDay = { date: string; status: StudentAttendanceStatus; batch: string; shift: string };
const weekday = (d: string) => DAYS[(new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7];

/** Everything about one student's classroom attendance between two dates, 30 days to begin with. */
export default function StudentReport({ name, roll, place, days, from, to, today, base }: { name: string; roll: string; place: string; days: ReportDay[]; from: string; to: string; today: string; base: string }) {
  const router = useRouter(), rate = attendanceRate(days);
  const back = (n: number) => new Date(Date.parse(`${today}T00:00:00Z`) - (n - 1) * 864e5).toISOString().slice(0, 10);
  const save = () => downloadCsv(`attendance-${roll}-${from}-to-${to}`, ['Date', 'Day', 'Batch', 'Shift', 'Status'], days.map((d) => [d.date, weekday(d.date), d.batch, d.shift, statusMeta(STUDENT_ATTENDANCE, d.status).label]));
  return (
    <div>
      <div className="print:hidden flex flex-wrap items-end gap-2 mb-4">
        <DateRange base={base} from={from} to={to} />
        {[30, 90].map((n) => <button key={n} className={btnSecondary} aria-pressed={from === back(n) && to === today} onClick={() => router.push(`${base}&from=${back(n)}&to=${today}`)}>Last {n} days</button>)}
        <span className="flex-1" /><button className={btnSecondary} disabled={!days.length} onClick={save}>Export CSV</button><PrintButton />
      </div>
      <h2 className="text-lg font-bold text-[#07133B]">{name} <span className="text-sm font-medium text-gray-500">{roll}</span></h2>
      <p className="mb-4 text-sm text-gray-600">{place} · {fmtDate(from)} to {fmtDate(to)}</p>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
        <StatCard label="Attendance" value={rate === null ? '—' : `${rate}%`} hint={`${days.length} ${days.length === 1 ? 'day' : 'days'} marked`} />
        {STUDENT_ATTENDANCE.map((a) => <StatCard key={a.value} label={a.label} value={days.filter((d) => d.status === a.value).length} tone={a.color} />)}
      </div>
      <Panel title="Day by day">
        {!days.length ? <p className="px-5 py-10 text-center text-sm text-gray-500">No attendance was marked between these dates.</p>
          : <ul className="divide-y divide-gray-50">{days.map((d) => <li key={d.date} className="px-5 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm"><span className="w-28 font-semibold text-gray-900">{fmtDate(d.date)}</span><span className="w-24 text-gray-500">{weekday(d.date)}</span><span className="flex-1 min-w-[10rem] text-gray-700">{[d.batch, d.shift].filter(Boolean).join(' · ')}</span><Badge {...statusMeta(STUDENT_ATTENDANCE, d.status)} /></li>)}</ul>}
      </Panel>
    </div>
  );
}
