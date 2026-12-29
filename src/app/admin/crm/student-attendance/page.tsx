import Link from 'next/link';
import { btnPrimary, btnSecondary, DbNotice, PageHeader } from '@/components/admin/AdminUI';
import MonthSheet from '@/components/crm/MonthSheet';
import { can } from '@/lib/access';
import { requirePage } from '@/lib/auth';
import { todayISO } from '@/lib/crm';
import { settingsOrDefault } from '@/lib/crmStore';
import { isDate, isMonth } from '@/lib/office';
import { parentPhone, STUDENT_ATTENDANCE, type Batch, type Mode, type Student, type StudentMark } from '@/lib/students';
import { listBatches, listStudentMarks, listStudents } from '@/lib/studentStore';
import ModeTabs, { AppNotice } from '@/components/crm/ModeTabs';
import { isOnlineBatch } from '@/lib/lists';
import { websitePrograms } from '@/lib/listStore';
import { appClasses, appConnected } from '@/lib/lmsStudents';
import OnlineClasses from './OnlineClasses';
import DayForm from './DayForm';

export const dynamic = 'force-dynamic';

export default async function StudentAttendancePage({ searchParams }: { searchParams: Promise<{ show?: string; batch?: string; date?: string; month?: string }> }) {
  const who = await requirePage('students', 'classes');
  const q = await searchParams, base = '/admin/crm/student-attendance';
  const tabs = (value: Mode) => <ModeTabs value={value} omit={['all']} href={(m) => (m === 'online' ? `${base}?show=online` : base)} />;
  const month = isMonth(q.month) ? q.month : null, date = isDate(q.date) && q.date <= todayISO() ? q.date : todayISO();
  if (q.show === 'online') {
    const m = month && month <= todayISO().slice(0, 7) ? month : todayISO().slice(0, 7), classes = await appClasses(`${m}-01`, `${m}-31`);
    return (
      <div className="max-w-7xl">
        <PageHeader eyebrow="CRM · Students" title="Student attendance" subtitle="Live classes in the app. Attendance is taken by itself." actions={tabs('online')} />
        {classes ? <OnlineClasses key={m} classes={classes} month={m} /> : <AppNotice connected={appConnected()} admin={who.admin} />}
      </div>
    );
  }
  let batches: Batch[] = [], students: Student[] = [], marks: StudentMark[] = [], warning: string | undefined;
  try {
    [batches, students, marks] = await Promise.all([listBatches(), listStudents(), listStudentMarks(month ? { from: `${month}-01`, to: `${month}-31` } : { from: date, to: date })]);
  } catch (e) { warning = (e as Error).message; }
  // Online batches are marked by the app, unless someone opens one here on purpose.
  const programs = await websitePrograms().catch(() => []);
  const batch = batches.find((b) => b.id === Number(q.batch)) ?? batches.find((b) => b.active && !isOnlineBatch(programs, b));
  const mine = marks.filter((m) => m.batch_id === batch?.id);
  const until = month ? `${month}-31` : date;
  // Whoever is in the batch now, plus anyone marked in it back then.
  const shown = students.filter((s) => mine.some((m) => m.student_id === s.id) || (s.batch_id === batch?.id && s.status === 'active' && s.joined <= until));
  const inst = await settingsOrDefault();

  return (
    <div className="max-w-7xl">
      <div className="print:hidden">
        <PageHeader eyebrow="CRM · Students" title="Student attendance" subtitle="Mark one batch at a time. Absent students' parents can be told on WhatsApp."
          actions={<>{tabs('offline')}{batch && <><Link href={`${base}?batch=${batch.id}`} className={month ? btnSecondary : btnPrimary}>Daily</Link><Link href={`${base}?batch=${batch.id}&month=${date.slice(0, 7)}`} className={month ? btnPrimary : btnSecondary}>Monthly sheet</Link></>}</>} />
        <DbNotice message={warning} />
        <div className="flex flex-wrap gap-1.5 mb-4">{batches.filter((b) => (b.active && !isOnlineBatch(programs, b)) || b.id === batch?.id).map((b) => <Link key={b.id} href={`${base}?batch=${b.id}${month ? `&month=${month}` : `&date=${date}`}`} className="px-3 py-1.5 rounded-lg text-xs font-semibold" style={b.id === batch?.id ? { background: '#0056D2', color: 'white' } : { background: 'white', color: '#374151', border: '1px solid #E5E7EB' }}>{b.name}</Link>)}</div>
      </div>
      {warning ? null : !batch || !shown.length ? <p className="bg-white rounded-2xl border border-[#E5E9F2] px-5 py-12 text-center text-sm text-gray-500">{batch ? 'No students in this batch on this date.' : 'No batches yet.'}{!batch && can(who, 'students') && <> <Link href="/admin/crm/batches" className="font-semibold text-[#0056D2]">Add a batch →</Link></>}</p>
        : month ? <MonthSheet title={batch.name} people={shown.map((s) => ({ id: s.id, name: s.name, sub: s.roll }))} marks={mine.map((m) => ({ id: m.student_id, date: m.date, status: m.status }))} statuses={STUDENT_ATTENDANCE} month={month} href={`${base}?batch=${batch.id}&month=`} file={`attendance-${batch.name}`} />
        : <DayForm key={`${batch.id}-${date}`} batchId={batch.id} date={date} institute={inst.name} marks={mine}
            // Phone numbers reach the page only for people who may see student details.
            students={shown.map((s) => ({ id: s.id, roll: s.roll, name: s.name, phone: can(who, 'students') ? parentPhone(s) : null }))}
            elsewhere={marks.filter((m) => m.batch_id !== batch.id).map((m) => m.student_id)} />}
    </div>
  );
}
