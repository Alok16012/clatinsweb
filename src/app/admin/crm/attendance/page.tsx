import Link from 'next/link';
import { btnPrimary, btnSecondary, DbNotice, PageHeader } from '@/components/admin/AdminUI';
import MonthSheet from '@/components/crm/MonthSheet';
import { listAttendance } from '@/lib/accounts';
import { requirePage } from '@/lib/auth';
import { todayISO } from '@/lib/crm';
import { ATTENDANCE, isDate, isMonth, type Attendance, type StaffName } from '@/lib/office';
import { listStaffNames } from '@/lib/team';
import DayForm from './DayForm';

export const dynamic = 'force-dynamic';

export default async function AttendancePage({ searchParams }: { searchParams: Promise<{ date?: string; month?: string }> }) {
  const who = await requirePage('attendance');
  const q = await searchParams;
  const month = isMonth(q.month) ? q.month : null;
  const date = isDate(q.date) && q.date <= todayISO() ? q.date : todayISO();
  let staff: StaffName[] = [], records: Attendance[] = [], warning: string | undefined;
  try {
    [staff, records] = await Promise.all([listStaffNames(), month ? listAttendance(`${month}-01`, `${month}-31`) : listAttendance(date, date)]);
  } catch (e) { warning = (e as Error).message; }
  // People who left stay on the sheets of the months they worked.
  const shown = staff.filter((m) => m.active || records.some((r) => r.member_id === m.id));

  return (
    <div className="max-w-7xl">
      <div className="print:hidden">
        <PageHeader eyebrow="CRM" title="Staff attendance" subtitle="Mark each day, then check the whole month in one sheet."
          actions={<><Link href="/admin/crm/attendance" className={month ? btnSecondary : btnPrimary}>Daily</Link><Link href={`/admin/crm/attendance?month=${date.slice(0, 7)}`} className={month ? btnPrimary : btnSecondary}>Monthly sheet</Link></>} />
        <DbNotice message={warning} />
      </div>
      {shown.length === 0 && !warning ? (
        <p className="bg-white rounded-2xl border border-[#E5E9F2] px-5 py-12 text-center text-sm text-gray-500">No staff added yet. {who.admin ? <Link href="/admin/crm/team" className="font-semibold text-[#0056D2]">Add your team →</Link> : 'Ask the admin to add them under Team & access.'}</p>
      ) : month ? <MonthSheet people={shown.map((m) => ({ id: m.id, name: m.name, sub: m.designation }))} statuses={ATTENDANCE} month={month} href="/admin/crm/attendance?month=" file="staff-attendance"
        marks={records.map((r) => ({ id: r.member_id, date: r.date, status: r.status, tip: [r.in_time && `${r.in_time} to ${r.out_time || '?'}`, r.note].filter(Boolean).join(' · ') }))} /> : <DayForm key={date} staff={shown} records={records} date={date} />}
    </div>
  );
}
