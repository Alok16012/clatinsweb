import Link from 'next/link';
import { btnPrimary, btnSecondary, DbNotice, PageHeader } from '@/components/admin/AdminUI';
import MonthSheet from '@/components/crm/MonthSheet';
import { listAttendance } from '@/lib/accounts';
import { requirePage } from '@/lib/auth';
import { todayISO } from '@/lib/crm';
import { appConnected, teacherClasses } from '@/lib/lmsStudents';
import { AppNotice } from '@/components/crm/ModeTabs';
import TeacherClasses from './TeacherClasses';
import { ATTENDANCE, dateSpan, isDate, isMonth, type Attendance, type StaffName } from '@/lib/office';
import { listStaffNames } from '@/lib/team';
import DayForm from './DayForm';

export const dynamic = 'force-dynamic';

export default async function AttendancePage({ searchParams }: { searchParams: Promise<{ show?: string; date?: string; month?: string; from?: string; to?: string }> }) {
  const who = await requirePage('attendance');
  const q = await searchParams;
  const tabs = (on: string) => <>{[['Daily', ''], ['Monthly sheet', `?month=${date.slice(0, 7)}`], ['Live classes', '?show=classes']].map(([label, to]) => <Link key={label} href={`/admin/crm/attendance${to}`} className={on === label ? btnPrimary : btnSecondary}>{label}</Link>)}</>;
  const month = isMonth(q.month) ? q.month : null;
  const date = isDate(q.date) && q.date <= todayISO() ? q.date : todayISO();
  if (q.show === 'classes') {
    const span = dateSpan(q.from, q.to), classes = await teacherClasses(span.from, span.to);
    return (
      <div className="max-w-7xl">
        <PageHeader eyebrow="CRM" title="Teachers in live classes" subtitle="Taken from the app by itself when a teacher starts and ends a class." actions={tabs('Live classes')} />
        {classes ? <TeacherClasses classes={classes} {...span} /> : <AppNotice connected={appConnected()} admin={who.admin} />}
      </div>
    );
  }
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
          actions={tabs(month ? 'Monthly sheet' : 'Daily')} />
        <DbNotice message={warning} />
      </div>
      {shown.length === 0 && !warning ? (
        <p className="bg-white rounded-2xl border border-[#E5E9F2] px-5 py-12 text-center text-sm text-gray-500">No staff added yet. {who.admin ? <Link href="/admin/crm/team" className="font-semibold text-[#0056D2]">Add your team →</Link> : 'Ask the admin to add them under Team & access.'}</p>
      ) : month ? <MonthSheet people={shown.map((m) => ({ id: m.id, name: m.name, sub: m.designation }))} statuses={ATTENDANCE} month={month} href="/admin/crm/attendance?month=" file="staff-attendance"
        marks={records.map((r) => ({ id: r.member_id, date: r.date, status: r.status, tip: [r.in_time && `${r.in_time} to ${r.out_time || '?'}`, r.classes && `${r.classes} offline`, r.online && `${r.online} online`, r.note].filter(Boolean).join(' · ') }))} /> : <DayForm key={date} staff={shown} records={records} date={date} />}
    </div>
  );
}
