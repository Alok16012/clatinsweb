import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge, btnPrimary, btnSecondary, PageHeader, Panel, StatCard } from '@/components/admin/AdminUI';
import WhatsApp from '@/components/crm/WhatsApp';
import { can } from '@/lib/access';
import { requirePage } from '@/lib/auth';
import { feeDues, fmtDate, inr, INVOICE_STATUSES, invoiceTotals, keptOf, lateFine, overdueAmount, refundedOf, statusMeta, todayISO } from '@/lib/crm';
import { listInvoices, settingsOrDefault } from '@/lib/crmStore';
import { attendanceRate, DELETED, maxMarks, parentPhone, rankOf, shiftLabel, STUDENT_ATTENDANCE, STUDENT_STATUSES } from '@/lib/students';
import { getStudent, listBatches, listStudentMarks, listTestMarks, listTests } from '@/lib/studentStore';
import CancelAdmission from './CancelAdmission';
import StudentActions from './StudentActions';
import AppPanels from '@/components/crm/AppPanels';
import { ModeBadge } from '@/components/crm/ModeTabs';
import { appRecord } from '@/lib/lmsStudents';
import { everyone } from '@/lib/people';
import { appLogin } from '@/lib/appSync';
import Refunds from '@/components/crm/Refunds';
import Checklist from './Checklist';

export const dynamic = 'force-dynamic';

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const who = await requirePage('students');
  const s = await getStudent(Number((await params).id));
  if (!s) notFound();
  const billing = can(who, 'billing'), gone = s.status === DELETED.value;
  const [batches, allMarks, tests, testMarks, bills] = await Promise.all([listBatches(), listStudentMarks(), listTests(), listTestMarks(), billing ? listInvoices() : []]);
  // First, because it may put the student into the batch that is shown below.
  const login = gone ? null : await appLogin(s);
  const app = (await everyone([s], batches)).people.find((p) => p.id === s.id), record = app?.app_id ? await appRecord(app.app_id) : null;
  const batch = batches.find((b) => b.id === s.batch_id), shift = batch?.shifts.find((x) => x.id === s.shift);
  const marks = allMarks.filter((m) => m.student_id === s.id).sort((a, b) => b.date.localeCompare(a.date));
  const month = marks.filter((m) => m.date.startsWith(todayISO().slice(0, 7)));
  const results = tests.flatMap((t) => {
    const all = testMarks.filter((m) => m.test_id === t.id), mine = all.find((m) => m.student_id === s.id);
    return mine ? [{ t, total: mine.total, rank: rankOf(mine.total, all), of: all.length }] : [];
  });
  const mine = bills.filter((i) => i.student_id === s.id), live = mine.filter((i) => i.status !== 'cancelled');
  const balance = live.reduce((n, i) => n + invoiceTotals(i).balance, 0), late = live.reduce((n, i) => n + overdueAmount(i), 0), rule = await settingsOrDefault(), fine = live.reduce((n, i) => n + lateFine(i, rule), 0);
  const next = live.flatMap(feeDues).filter((d) => d.date >= todayISO()).sort((a, b) => a.date.localeCompare(b.date))[0];
  const back = mine.reduce((n, i) => n + refundedOf(i), 0);
  const kept = mine.reduce((n, i) => n + Math.max(0, keptOf(i)), 0);
  const rate = (r: number | null) => (r === null ? '—' : `${r}%`);
  const info: [string, string][] = [['Student phone', s.phone], ['Parent', s.guardian_name], ['Parent phone', s.guardian_phone], ['Email', s.email], ['Date of birth', s.dob && fmtDate(s.dob)], ['School / class', s.school], ['Target', s.target], ['Address', s.address], ['Joined', fmtDate(s.joined)], ...(s.status === 'active' ? [] : [['Last day', fmtDate(s.left_on)] as [string, string]]), ['Notes', s.notes]];

  return (
    <div className="max-w-6xl">
      <Link href="/admin/crm/students" className="text-xs font-semibold text-gray-500 hover:text-[#0056D2]">← Students</Link>
      <PageHeader title={s.name} subtitle={`${s.roll} · ${[batch?.name ?? 'No batch yet', shift && shiftLabel(shift)].filter(Boolean).join(' · ')}`} actions={<>
        <WhatsApp phone={parentPhone(s)} text={`Dear ${s.guardian_name || 'Parent'}, `} label="WhatsApp parent" />
        <Link href={`/admin/crm/students/${s.id}/card`} className={btnSecondary}>ID card</Link>
        {billing && !gone && <Link href={`/admin/crm/invoices/new?student=${s.id}`} className={btnPrimary}>+ Fee invoice</Link>}
        {s.status === 'active' && <CancelAdmission id={s.id} name={s.name} kept={billing ? kept : null} due={billing ? balance : null} mode={mine.flatMap((i) => i.payments).at(-1)?.mode ?? 'Cash'} />}
        <StudentActions student={s} batches={batches} />
      </>} />
      <div className="mb-5"><Badge {...statusMeta([...STUDENT_STATUSES, DELETED], s.status)} /> {app && <ModeBadge {...app} />}{s.status === 'pending' && <Link href="/admin/crm/students" className="ml-3 text-sm font-semibold text-[#0056D2]">Verify this admission →</Link>}</div>
      {login && <p className={`mb-5 rounded-xl px-4 py-3 text-sm ${login.ok ? 'bg-[#E7F6EE] text-[#0F7A4E]' : 'bg-[#FEF4E8] text-[#A1450F]'}`}>{login.text}</p>}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Attendance this month" value={rate(attendanceRate(month))} />
        <StatCard label="Attendance in all" value={rate(attendanceRate(marks))} hint={marks.length ? `Absent on ${marks.filter((m) => m.status === 'absent').length} of ${marks.length} days` : undefined} />
        {billing && <StatCard label="Fee still to pay" value={live.length ? inr(balance) : 'No invoice'} hint={next ? `Next ${inr(next.amount)} on ${fmtDate(next.date)}` : undefined} tone="#07133B" />}
        {billing && <StatCard label="Overdue now" value={inr(late)} hint={fine > 0 ? `+ ${inr(fine)} late fine till today` : undefined} tone={late > 0 ? '#B42318' : '#0F7A4E'} />}
      </div>
      <div className="grid lg:grid-cols-2 gap-4 items-start">
        <Panel title="Details"><dl className="px-5 py-3 text-sm divide-y divide-gray-50">{info.filter(([, v]) => v).map(([k, v]) => <div key={k} className="py-2 flex gap-4"><dt className="w-32 shrink-0 text-gray-500">{k}</dt><dd className="text-gray-900 whitespace-pre-line min-w-0 break-words">{v}</dd></div>)}</dl></Panel>
        <Checklist student={s} />
        {billing && (
          <Panel title="Fees">
            {mine.length === 0 ? <p className="px-5 py-6 text-sm text-gray-500 text-center">No fee invoice yet.</p> : (
              <ul className="divide-y divide-gray-50">{mine.map((i) => <li key={i.id}><Link href={`/admin/crm/invoices/${i.id}`} className="px-5 py-3 flex items-center gap-3 text-sm hover:bg-gray-50"><b className="text-[#0056D2]">{i.number}</b><span className="flex-1 text-xs text-gray-500">Paid {inr(i.paid)} of {inr(i.total)}{refundedOf(i) > 0 && `, ${inr(refundedOf(i))} refunded`}</span><Badge {...statusMeta(INVOICE_STATUSES, i.status)} /></Link></li>)}</ul>
            )}
          </Panel>
        )}
        {billing && mine.length > 0 && <Panel title={`Refunds${back ? `: ${inr(back)} given back` : ''}`}><Refunds bills={mine} admin={who.admin} /></Panel>}
        <Panel title="Offline test results">
          {results.length === 0 ? <p className="px-5 py-6 text-sm text-gray-500 text-center">No marks yet.</p> : (
            <ul className="divide-y divide-gray-50">{results.map((r) => <li key={r.t.id}><Link href={`/admin/crm/tests/${r.t.id}`} className="px-5 py-3 flex items-center gap-3 text-sm hover:bg-gray-50"><span className="flex-1 min-w-0"><span className="block font-semibold text-gray-900 truncate">{r.t.name}</span><span className="text-xs text-gray-500">{fmtDate(r.t.date)}</span></span><b>{r.total}/{maxMarks(r.t)}</b><span className="text-xs text-gray-500 w-20 text-right">Rank {r.rank} of {r.of}</span></Link></li>)}</ul>
          )}
        </Panel>
        <Panel title="Classroom attendance, last 15 days" action={<Link href={`/admin/crm/student-attendance?student=${s.id}`} className="text-sm font-semibold text-[#0056D2]">Full record →</Link>}>
          {marks.length === 0 ? <p className="px-5 py-6 text-sm text-gray-500 text-center">No attendance yet.</p> : <ul className="p-4 flex flex-wrap gap-2">{marks.slice(0, 15).map((m) => { const st = statusMeta(STUDENT_ATTENDANCE, m.status); return <li key={m.date} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold" style={{ color: st.color, background: st.bg }}>{fmtDate(m.date).slice(0, 6)} · {st.label}</li>; })}</ul>}
        </Panel>
        {record && <AppPanels r={record} billing={billing} />}
      </div>
    </div>
  );
}
