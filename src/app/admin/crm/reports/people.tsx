import { StatCard } from '@/components/admin/AdminUI';
import { listAttendance } from '@/lib/accounts';
import { fmtDate, followUpDue, isClosedLead, LEAD_SOURCES, todayISO, type Activity } from '@/lib/crm';
import { listLeads, listRows } from '@/lib/crmStore';
import { shownOptions } from '@/lib/listStore';
import { leadPeople } from '@/lib/leadStore';
import { before, buckets, change, dayOf, daysBetween, groupBy, percent, sum, within, type Period } from '@/lib/reports';
import { attendanceRate, maxMarks } from '@/lib/students';
import { listBatches, listStudentMarks, listStudentNames, listTestMarks, listTests } from '@/lib/studentStore';
import { listStaffNames } from '@/lib/team';
import { BLUE, Bars, Columns, ORANGE } from './Charts';
import ReportTable from './ReportTable';

const isWon = (a: Activity) => a.type === 'Status' && (/→ (Admission done|Converted)$/.test(a.text) || a.text.startsWith('Converted automatically'));
const stamps = (p: Period) => ({ column: 'created_at', from: new Date(`${p.from}T00:00:00+05:30`).toISOString(), to: new Date(`${p.to}T23:59:59.999+05:30`).toISOString() });

export async function leadNumbers(p: Period) {
  const [leads, log] = await Promise.all([listLeads(), listRows<Activity>('crm_activities', stamps(p))]);
  const fresh = leads.filter((l) => within(dayOf(l.created_at), p)), calls = log.filter((a) => a.type === 'Call');
  const byId = new Map(leads.map((l) => [l.id, l])), won = new Map<number, string>();
  // One admission per lead, on the day it was last marked, if it still stands.
  for (const a of [...log].reverse()) if (isWon(a) && byId.get(Number(a.lead_id))?.status === 'converted') won.set(Number(a.lead_id), dayOf(a.created_at));
  return { leads, fresh, calls, won, byId, earlier: leads.filter((l) => within(dayOf(l.created_at), before(p))).length };
}
type LeadN = Awaited<ReturnType<typeof leadNumbers>>;
export const LeadCards = ({ n, p }: { n: LeadN; p: Period }) => (
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
    <StatCard label="New leads" value={n.fresh.length} hint={change(n.fresh.length, n.earlier, daysBetween(p.from, p.to))} />
    <StatCard label="Admissions from leads" value={n.won.size} hint="Marked in this period" tone="#0F7A4E" />
    <StatCard label="Calls made" value={n.calls.length} hint={`${n.calls.filter((c) => c.text === 'Talked').length} talked`} tone="#6D28D9" />
    <StatCard label="Follow-ups due (today)" value={n.leads.filter((l) => followUpDue(l)).length} hint={`${n.leads.filter((l) => l.status === 'new').length} leads never called`} tone="#B42318" />
  </div>
);
export const LeadChart = ({ n, p }: { n: LeadN; p: Period }) => {
  const b = buckets(p), won = [...n.won.values()];
  return <Columns title="New leads and admissions" labels={b.map((x) => x.label)} series={[{ name: 'New leads', color: BLUE, values: b.map((x) => n.fresh.filter((l) => within(dayOf(l.created_at), x)).length) }, { name: 'Admissions', color: ORANGE, values: b.map((x) => won.filter((d) => within(d, x)).length) }]} empty="No leads came in this period." />;
};

export async function LeadsReport({ p }: { p: Period }) {
  const [n, team] = await Promise.all([leadNumbers(p), leadPeople().catch(() => [])]);
  const stages = await shownOptions('stages');
  const tag = `${p.from}-to-${p.to}`, joined = (list: typeof n.fresh) => list.filter((l) => l.status === 'converted').length;
  const split = (title: string, file: string, first: string, name: (l: (typeof n.fresh)[number]) => string) => (
    <ReportTable title={title} file={`${file}-${tag}`} cols={[{ name: first }, { name: 'New leads', kind: 'number' }, { name: 'Joined so far', kind: 'number' }, { name: 'Joined %', kind: 'percent' }]} rows={groupBy(n.fresh, name).map((g) => [g.label, g.value, joined(g.rows), percent(joined(g.rows), g.value)])} />
  );
  const names = [...new Set([...team.map((m) => m.name), ...n.leads.map((l) => l.assigned_to)])].filter(Boolean).sort();
  const gone = n.fresh.filter((l) => ['not_interested', 'lost'].includes(l.status));
  return (
    <div className="space-y-6">
      <LeadCards n={n} p={p} />
      <LeadChart n={n} p={p} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Bars title="Where they are now" rows={stages.map((s) => ({ label: s.label, value: n.fresh.filter((l) => l.status === s.value).length }))} max={stages.length} empty="No new leads." />
        <Bars title="What calls ended in" rows={groupBy(n.calls, (c) => (c.text.length > 30 ? 'Other notes' : c.text))} empty="No calls were logged." />
        <Bars title="Why leads were lost" rows={groupBy(gone, (l) => l.details.lost_reason || 'No reason noted')} empty="No leads were lost." />
      </div>
      {split('By source', 'leads-by-source', 'Source', (l) => LEAD_SOURCES[l.source] ?? l.source)}
      <ReportTable title="By person" file={`leads-by-person-${tag}`} cols={[{ name: 'Person' }, { name: 'New leads', kind: 'number' }, { name: 'Calls', kind: 'number' }, { name: 'Talked', kind: 'number' }, { name: 'Admissions', kind: 'number' }, { name: 'Open leads now', kind: 'number' }, { name: 'Follow-ups late', kind: 'number' }]}
        rows={names.map((name) => { const mine = n.leads.filter((l) => l.assigned_to === name), calls = n.calls.filter((c) => c.by_name === name); return [name, n.fresh.filter((l) => l.assigned_to === name).length, calls.length, calls.filter((c) => c.text === 'Talked').length, [...n.won.keys()].filter((id) => n.byId.get(id)?.assigned_to === name).length, mine.filter((l) => !isClosedLead(l.status)).length, mine.filter((l) => followUpDue(l)).length]; })} empty="No telecallers yet." />
      <div className="grid gap-6 lg:grid-cols-2">
        {split('By class', 'leads-by-class', 'Class', (l) => l.details.class ?? '')}
        {split('By course', 'leads-by-course', 'Course', (l) => l.program || l.exam)}
        {split('By city', 'leads-by-city', 'City', (l) => l.city)}
        {split('By lead form', 'leads-by-form', 'Form', (l) => l.details.form ?? 'Did not use a form')}
      </div>
    </div>
  );
}

export async function studentNumbers(p: Period) {
  const [everyone, batches, marks] = await Promise.all([listStudentNames(), listBatches(), listStudentMarks({ from: p.from, to: p.to })]);
  const students = everyone.filter((s) => s.status !== 'pending');
  return { students, batches, marks, pending: everyone.length - students.length, joined: students.filter((s) => within(s.joined, p)), earlier: students.filter((s) => within(s.joined, before(p))).length, studying: students.filter((s) => s.status === 'active') };
}
export const StudentCards = ({ n, p }: { n: Awaited<ReturnType<typeof studentNumbers>>; p: Period }) => {
  const rate = attendanceRate(n.marks);
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard label="Studying now" value={n.studying.length} hint={`${n.batches.filter((b) => b.active).length} running batches`} />
      <StatCard label="New admissions" value={n.joined.length} hint={change(n.joined.length, n.earlier, daysBetween(p.from, p.to))} tone="#0F7A4E" />
      <StatCard label="Attendance" value={rate === null ? 'Not marked' : `${rate}%`} hint={`${new Set(n.marks.map((m) => m.date)).size} days marked`} tone="#6D28D9" />
      <StatCard label="Waiting to be verified" value={n.pending} hint="From leads" tone="#A1450F" />
    </div>
  );
};

export async function StudentsReport({ p }: { p: Period }) {
  const [n, tests, testMarks] = await Promise.all([studentNumbers(p), listTests(), listTestMarks()]);
  const b = buckets(p), tag = `${p.from}-to-${p.to}`, batchName = (id: number | null) => n.batches.find((x) => x.id === id)?.name ?? 'No batch';
  const low = n.studying.map((s) => { const m = n.marks.filter((x) => x.student_id === s.id); return { s, rate: attendanceRate(m), days: m.length, absent: m.filter((x) => x.status === 'absent').length }; }).filter((x) => x.rate !== null).sort((a, c) => a.rate! - c.rate!);
  return (
    <div className="space-y-6">
      <StudentCards n={n} p={p} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Columns title="New admissions" labels={b.map((x) => x.label)} series={[{ name: 'Admissions', color: BLUE, values: b.map((x) => n.joined.filter((s) => within(s.joined, x)).length) }]} empty="No admissions in this period." />
        <Bars title="Students in each batch" rows={groupBy(n.studying, (s) => batchName(s.batch_id))} empty="No students yet." />
      </div>
      <ReportTable title="Batches" file={`batches-${tag}`} cols={[{ name: 'Batch' }, { name: 'Students', kind: 'number' }, { name: 'Seats', kind: 'number' }, { name: 'Seats left', kind: 'number' }, { name: 'Attendance', kind: 'percent' }, { name: 'New in this period', kind: 'number' }]}
        rows={n.batches.filter((x) => x.active).map((x) => { const size = n.studying.filter((s) => s.batch_id === x.id).length; return [x.name, size, x.capacity || null, x.capacity ? x.capacity - size : null, attendanceRate(n.marks.filter((m) => m.batch_id === x.id)), n.joined.filter((s) => s.batch_id === x.id).length]; })} empty="No batches yet." />
      <ReportTable title="Attendance, lowest first" file={`student-attendance-${tag}`} cols={[{ name: 'Student' }, { name: 'Roll no.' }, { name: 'Batch' }, { name: 'Days marked', kind: 'number' }, { name: 'Absent', kind: 'number' }, { name: 'Attendance', kind: 'percent' }]} rows={low.map((x) => [x.s.name, x.s.roll, batchName(x.s.batch_id), x.days, x.absent, x.rate])} empty="No attendance was marked." />
      <ReportTable title="Tests" file={`tests-${tag}`} cols={[{ name: 'Test' }, { name: 'Date' }, { name: 'Batch' }, { name: 'Students', kind: 'number' }, { name: 'Out of', kind: 'number' }, { name: 'Average', kind: 'number' }, { name: 'Highest', kind: 'number' }]}
        rows={tests.filter((t) => within(t.date, p)).map((t) => { const m = testMarks.filter((x) => x.test_id === t.id); return [t.name, fmtDate(t.date), t.batch_id ? batchName(t.batch_id) : 'All batches', m.length, maxMarks(t), m.length ? Math.round((sum(m, (x) => x.total) / m.length) * 10) / 10 : null, m.length ? Math.max(...m.map((x) => x.total)) : null]; })} />
      <ReportTable title="New admissions" file={`admissions-${tag}`} cols={[{ name: 'Student' }, { name: 'Roll no.' }, { name: 'Batch' }, { name: 'Joined' }]} rows={n.joined.map((s) => [s.name, s.roll, batchName(s.batch_id), fmtDate(s.joined)])} />
    </div>
  );
}

export async function StaffReport({ p }: { p: Period }) {
  const [staff, marks, log] = await Promise.all([listStaffNames(), listAttendance(p.from, p.to), listRows<Activity>('crm_activities', stamps(p))]);
  const team = staff.filter((s) => s.active || marks.some((m) => m.member_id === s.id)), today = marks.filter((m) => m.date === todayISO());
  const count = (list: typeof marks, ...of: string[]) => list.filter((m) => of.includes(m.status)).length;
  const rows = team.map((s) => { const m = marks.filter((x) => x.member_id === s.id), work = count(m, 'present', 'half', 'absent', 'leave'); return { s, m, worked: count(m, 'present') + count(m, 'half') / 2, rate: work ? percent(count(m, 'present') + count(m, 'half') / 2, work) : null, did: log.filter((a) => a.by_name === s.name) }; });
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Staff working here" value={staff.filter((s) => s.active).length} />
        <StatCard label="Present today" value={today.length ? count(today, 'present', 'half') : p.to < todayISO() ? '–' : 'Not marked'} tone="#0F7A4E" />
        <StatCard label="Absent days" value={count(marks, 'absent')} hint="All staff, this period" tone="#B42318" />
        <StatCard label="Leave days" value={count(marks, 'leave')} hint="All staff, this period" tone="#6D28D9" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Bars title="Days worked" rows={rows.map((r) => ({ label: r.s.name, value: r.worked })).sort((a, b) => b.value - a.value)} max={12} empty="No attendance was marked." />
        <Bars title="Entries made on leads" rows={groupBy(log.filter((a) => a.by_name), (a) => a.by_name!)} max={12} empty="Nobody worked on leads." />
      </div>
      <ReportTable title="Staff attendance and work" file={`staff-${p.from}-to-${p.to}`} cols={[{ name: 'Name' }, { name: 'Job' }, { name: 'Present', kind: 'number' }, { name: 'Half days', kind: 'number' }, { name: 'Absent', kind: 'number' }, { name: 'Leave', kind: 'number' }, { name: 'Attendance', kind: 'percent' }, { name: 'Calls', kind: 'number' }, { name: 'All lead entries', kind: 'number' }]}
        rows={rows.map((r) => [r.s.name, r.s.designation, count(r.m, 'present'), count(r.m, 'half'), count(r.m, 'absent'), count(r.m, 'leave'), r.rate, r.did.filter((a) => a.type === 'Call').length, r.did.length])} empty="No staff yet." />
    </div>
  );
}
