import Link from 'next/link';
import { btnPrimary, btnSecondary, DbNotice, PageHeader, Panel } from '@/components/admin/AdminUI';
import MonthSheet from '@/components/crm/MonthSheet';
import { can } from '@/lib/access';
import { requirePage } from '@/lib/auth';
import { fmtDate, todayISO } from '@/lib/crm';
import { settingsOrDefault } from '@/lib/crmStore';
import { dateSpan, isDate, isMonth } from '@/lib/office';
import { NO_SHIFT, shiftLabel, shiftOf, STUDENT_ATTENDANCE, type Batch, type Mode, type Student, type StudentMark } from '@/lib/students';
import { listBatches, listStudentMarks, listStudents } from '@/lib/studentStore';
import ModeTabs, { AppNotice } from '@/components/crm/ModeTabs';
import { courseOfBatch, isOnlineBatch } from '@/lib/lists';
import { websitePrograms } from '@/lib/listStore';
import { appClasses, appConnected } from '@/lib/lmsStudents';
import OnlineClasses from './OnlineClasses';
import DayForm from './DayForm';
import DateNav from './DateNav';
import { placeOptions } from '@/lib/places';
import Filters from './Filters';
import StudentReport from './StudentReport';

export const dynamic = 'force-dynamic';

type Query = { show?: string; course?: string; batch?: string; shift?: string; student?: string; date?: string; month?: string; from?: string; to?: string };

export default async function StudentAttendancePage({ searchParams }: { searchParams: Promise<Query> }) {
  const who = await requirePage('students', 'classes');
  const q = await searchParams, base = '/admin/crm/student-attendance', today = todayISO();
  const tabs = (value: Mode) => <ModeTabs value={value} omit={['all']} href={(m) => (m === 'online' ? `${base}?show=online` : base)} />;
  if (q.show === 'online') {
    const span = dateSpan(q.from, q.to), classes = await appClasses(span.from, span.to);
    return (
      <div className="max-w-7xl">
        <PageHeader eyebrow="CRM · Students" title="Student attendance" subtitle="Live classes in the app. Attendance is taken by itself." actions={tabs('online')} />
        {classes ? <OnlineClasses classes={classes} {...span} /> : <AppNotice connected={appConnected()} admin={who.admin} />}
      </div>
    );
  }

  const one = Number(q.student) || 0, date = isDate(q.date) && q.date <= today ? q.date : today;
  const month = !one && q.batch && isMonth(q.month) ? q.month : null;
  const back30 = new Date(Date.parse(`${today}T00:00:00Z`) - 29 * 864e5).toISOString().slice(0, 10);
  const span = one ? dateSpan(q.from ?? back30, q.to) : month ? { from: `${month}-01`, to: `${month}-31` } : { from: date, to: date };
  let batches: Batch[] = [], students: Student[] = [], marks: StudentMark[] = [], warning: string | undefined;
  try { [batches, students, marks] = await Promise.all([listBatches(), listStudents(), listStudentMarks(span)]); } catch (e) { warning = (e as Error).message; }
  const programs = await websitePrograms().catch(() => []);

  const student = students.find((s) => s.id === one);
  const batch = batches.find((b) => String(b.id) === q.batch);
  // Online batches are marked by the app, unless someone opens one here on purpose.
  const offline = batches.filter((b) => (b.active && !isOnlineBatch(programs, b)) || b.id === batch?.id);
  const choices = placeOptions(programs, batches).filter((o) => offline.some((b) => String(b.id) === o.key) || (!o.online && !batches.some((b) => String(b.id) === o.key)));
  const chosen = choices.find((c) => c.key === q.batch), courses = [...new Set(choices.map((c) => c.course))].sort();
  const course = chosen?.course ?? (courses.includes(q.course ?? '') ? q.course! : '');
  const shift = batch && (q.shift === NO_SHIFT || batch.shifts.some((s) => s.id === q.shift)) ? q.shift! : '';
  const url = (to: Partial<Query>) => `${base}?${new URLSearchParams(Object.entries({ course, batch: chosen?.key, shift, ...to }).filter((x): x is [string, string] => !!x[1]))}`;

  /** Who belongs to a batch on the dates shown: in it now, or marked in it then. */
  const peopleOf = (b: Batch) => {
    const mine = marks.filter((m) => m.batch_id === b.id), until = month ? `${month}-31` : date;
    return students.filter((s) => mine.some((m) => m.student_id === s.id) || (s.batch_id === b.id && s.status === 'active' && s.joined <= until))
      .map((s) => ({ s, marks: mine.filter((m) => m.student_id === s.id) }));
  };
  const placeOf = (s: Student) => { const b = batches.find((x) => x.id === s.batch_id), t = b?.shifts.find((x) => x.id === s.shift); return [b?.name ?? 'No batch', t && shiftLabel(t)].filter(Boolean).join(' · '); };

  const shown = !batch ? [] : peopleOf(batch).flatMap(({ s, marks: all }) => {
    if (!shift) return [{ s, marks: all }];
    const here = all.filter((m) => shiftOf(batch, s, m) === shift);
    // On one day, the shift they were marked in counts; else the one they are in now.
    return here.length || (shiftOf(batch, s) === shift && (month || !all.length)) ? [{ s, marks: here }] : [];
  });

  function overview() {
    const rows = offline.filter((b) => !course || courseOfBatch(programs, b) === course).flatMap((b) => {
      const people = peopleOf(b), line = (id: string, name: string) => {
        const inside = people.filter(({ s, marks: m }) => !id || shiftOf(b, s, m[0]) === id), count = (...v: string[]) => inside.filter((p) => v.includes(p.marks[0]?.status)).length;
        return { b, id, name, n: inside.length, came: count('present', 'late'), absent: count('absent'), leave: count('leave') };
      };
      return b.shifts.length ? [...b.shifts.map((s) => line(s.id, shiftLabel(s))), line(NO_SHIFT, 'Without a shift')].filter((r) => r.id !== NO_SHIFT || r.n) : [line('', '—')];
    });
    return (
      <>
        <DateNav date={date} href={url({ date: '' })} />
        <Panel title={`${course || 'All courses'}, ${fmtDate(date)}`}>
          {!rows.length ? <p className="px-5 py-10 text-center text-sm text-gray-500">No students have been admitted to this course yet.</p> : (
            <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-sm">
              <thead><tr className="text-left text-xs text-gray-500 border-b border-gray-100">{['Course', 'Batch', 'Shift', 'Students', 'Came', 'Absent', 'Leave', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-gray-50">{rows.map((r) => { const left = r.n - r.came - r.absent - r.leave; return (
                <tr key={`${r.b.id}-${r.id}`}>
                  <td className="px-4 py-3 text-gray-600">{courseOfBatch(programs, r.b)}</td><td className="px-4 py-3 font-semibold text-gray-900">{r.b.name}</td><td className="px-4 py-3 text-gray-700">{r.name}</td>
                  <td className="px-4 py-3 font-semibold">{r.n}</td><td className="px-4 py-3 font-semibold text-[#0F7A4E]">{r.came}</td><td className="px-4 py-3 font-semibold text-[#B42318]">{r.absent}</td><td className="px-4 py-3 text-[#7C3AED] font-semibold">{r.leave}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">{r.n > 0 && <Link className={`${left ? btnPrimary : btnSecondary} !px-3 !py-1.5 !text-xs`} href={url({ course: courseOfBatch(programs, r.b), batch: String(r.b.id), shift: r.id, date })}>{left ? `Mark ${left} left` : 'All marked'}</Link>}</td>
                </tr>); })}</tbody>
            </table></div>)}
        </Panel>
      </>
    );
  }

  const inst = await settingsOrDefault(), phones = can(who, 'students'), shiftName = batch?.shifts.find((s) => s.id === shift)?.name;
  const empty = (text: string) => <p className="bg-white rounded-2xl border border-[#E5E9F2] px-5 py-12 text-center text-sm text-gray-500">{text}{phones && batch && shift && <> <Link href={`/admin/crm/students?batch=${encodeURIComponent(batch.name)}`} className="font-semibold text-[#0056D2]">Put students in this shift →</Link></>}</p>;
  return (
    <div className="max-w-7xl">
      <div className="print:hidden">
        <PageHeader eyebrow="CRM · Students" title="Student attendance" subtitle="Choose the course, batch and shift, then mark the students in it. Or open one student’s record."
          actions={<>{tabs('offline')}{batch && !student && <><Link href={url({ date })} className={month ? btnSecondary : btnPrimary}>Daily</Link><Link href={url({ month: date.slice(0, 7) })} className={month ? btnPrimary : btnSecondary}>Monthly sheet</Link></>}</>} />
        <DbNotice message={warning} />
        {!warning && <Filters value={{ course, batch: chosen?.key ?? '', shift, student: student ? String(student.id) : '' }} courses={courses} batches={choices} keep={month ? `month=${month}` : date !== today ? `date=${date}` : ''}
          students={students.filter((s) => s.status !== 'pending').map((s) => { const b = batches.find((x) => x.id === s.batch_id); return { id: s.id, name: s.name, roll: s.roll, batch: b ? String(b.id) : '', shift: b ? shiftOf(b, s) : '' }; })} />}
      </div>
      {warning ? null
        : student ? <StudentReport name={student.name} roll={student.roll} place={placeOf(student)} {...span} today={today} base={url({ student: String(student.id) })}
            days={marks.filter((m) => m.student_id === student.id).sort((a, b) => b.date.localeCompare(a.date)).map((m) => { const b = batches.find((x) => x.id === m.batch_id); return { date: m.date, status: m.status, batch: b?.name ?? '', shift: b?.shifts.find((x) => x.id === m.shift)?.name ?? '' }; })} />
        : !chosen ? overview()
        : !batch ? empty('No students have been admitted to this batch yet.')
        : month ? (shown.length ? <MonthSheet title={[batch.name, shiftName].filter(Boolean).join(', ')} people={shown.map(({ s }) => ({ id: s.id, name: s.name, sub: s.roll }))} marks={shown.flatMap((x) => x.marks).map((m) => ({ id: m.student_id, date: m.date, status: m.status }))} statuses={STUDENT_ATTENDANCE} month={month} href={`${url({})}&month=`} file={`attendance-${[batch.name, shiftName].filter(Boolean).join('-')}`} /> : empty('No students here in this month.'))
        : <>
          <DateNav date={date} href={url({})} />
          {!shown.length ? empty(`No students in this ${shift ? 'shift' : 'batch'} on this date.`)
            : <DayForm key={`${batch.id}-${shift}-${date}`} batchId={batch.id} date={date} today={today} institute={inst.name} marks={shown.flatMap((x) => x.marks)}
                // Phone numbers reach the page only for people who may see student details.
                students={shown.map(({ s, marks: m }) => { const t = batch.shifts.find((x) => x.id === shiftOf(batch, s, m[0])); return { id: s.id, roll: s.roll, name: s.name, phone: phones ? s.phone : null, parent: phones ? s.guardian_phone : null, shift: shift ? '' : t?.name ?? '', place: [batch.name, t?.name].filter(Boolean).join(', ') }; })}
                elsewhere={marks.filter((m) => m.batch_id !== batch.id).map((m) => m.student_id)} />}
        </>}
    </div>
  );
}
