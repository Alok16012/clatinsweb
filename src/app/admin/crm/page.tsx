export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { requirePage } from '@/lib/auth';
import { shownOptions } from '@/lib/listStore';
import { can, CRM_AREAS, leadScope, REPORT_AREAS } from '@/lib/access';
import { loadCrm } from '@/lib/adminData';
import { syncLmsLeads } from '@/lib/lmsLeads';
import { after } from 'next/server';
import { syncApp } from '@/lib/appSync';
import { canOpenLead } from '@/lib/leadStore';
import { attendanceRate } from '@/lib/students';
import { listStudentMarks, listStudentNames } from '@/lib/studentStore';
import { fmtDate, inr, INVOICE_STATUSES, isOverdue, LEAD_SOURCES, LEAD_STATUSES, feeDues, followUpDue, overdueAmount, refundedOf, quoteStatus, statusMeta, todayISO } from '@/lib/crm';
import { Badge, btnPrimary, btnSecondary, DbNotice, HubLink, PageHeader, Panel, StatCard } from '@/components/admin/AdminUI';

export default async function CrmHub() {
  const who = await requirePage(...CRM_AREAS);
  const scope = leadScope(who), seesLeads = !!scope, seesBills = can(who, 'billing');
  after(() => syncApp());
  await (seesLeads && syncLmsLeads());
  // Only what this person may open is loaded at all.
  const { leads: allLeads, invoices, quotations, warning } = await loadCrm(...(seesLeads ? ['leads' as const] : []), ...(seesBills ? ['invoices' as const, 'quotations' as const] : []));
  const leads = allLeads.filter((l) => canOpenLead(who, l));

  const seesClasses = can(who, 'classes') || can(who, 'students');
  const [students, marks] = seesClasses ? await Promise.all([listStudentNames(), listStudentMarks({ from: todayISO(), to: todayISO() })]).catch(() => [[], []] as [never[], never[]]) : [[], []];
  const pending = students.filter((s) => s.status === 'pending').length;
  const studying = students.filter((s) => s.status === 'active'), present = attendanceRate(marks);

  const live = invoices.filter((i) => i.status !== 'cancelled');
  const billed = live.reduce((s, i) => s + i.total, 0);
  const collected = live.reduce((s, i) => s + i.paid, 0);
  const monthStart = `${todayISO().slice(0, 7)}-01`;
  const inMonth = (list: { date: string; amount: number }[]) => list.filter((p) => p.date >= monthStart).reduce((s, p) => s + p.amount, 0);
  const thisMonth = inMonth(invoices.flatMap((i) => i.payments)) - inMonth(invoices.flatMap((i) => i.refunds ?? [])), refunded = invoices.reduce((s, i) => s + refundedOf(i), 0);
  const today = todayISO(), soon = todayISO(3);
  const todo = [
    ...leads.filter((l) => followUpDue(l, today)).map((l) => ({ key: `l${l.id}`, date: l.follow_up, href: `/admin/leads?lead=${l.id}`, what: 'Follow up', who: l.name, note: l.phone })),
    ...invoices.filter(isOverdue).map((i) => ({ key: `i${i.id}`, date: feeDues(i)[0].date, href: `/admin/crm/invoices/${i.id}`, what: 'Overdue fee', who: i.bill_name, note: `${i.number} · ${inr(overdueAmount(i))}` })),
    ...quotations.filter((q) => quoteStatus(q) === 'sent' && q.valid_until && q.valid_until <= soon).map((q) => ({ key: `q${q.id}`, date: q.valid_until, href: `/admin/crm/quotations/${q.id}`, what: 'Quotation expiring', who: q.bill_name, note: `${q.number} · ${inr(q.total)}` })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  const bySource = new Map<string, { key: string; n: number; won: number }>();
  for (const l of leads) {
    const key = l.source || 'other';
    const row = bySource.get(key) ?? { key, n: 0, won: 0 };
    row.n += 1;
    if (l.status === 'converted') row.won += 1;
    bySource.set(key, row);
  }
  const stages = (seesLeads ? await shownOptions('stages') : []).map((s) => ({ hint: '', ...statusMeta(LEAD_STATUSES, s.value) }));
  const sources = [...bySource.values()].sort((x, y) => y.n - x.n);
  const converted = leads.filter((l) => l.status === 'converted').length;

  return (
    <div className="max-w-6xl">
      <PageHeader
        eyebrow="CRM" title={who.admin ? 'CRM overview' : `Hello, ${who.name}`}
        subtitle={scope === 'own' && who.areas.length === 1 ? 'Your leads and today’s calls.' : 'Enquiries, fees, accounts and your team in one place.'}
        actions={<>{seesLeads && <Link href="/admin/leads?add=1" className={btnSecondary}>+ Add lead</Link>}{seesBills && <><Link href="/admin/crm/quotations/new" className={btnSecondary}>+ New quotation</Link><Link href="/admin/crm/invoices/new" className={btnPrimary}>+ New invoice</Link></>}</>}
      />
      <DbNotice message={warning} />

      {seesClasses && <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Offline students" value={studying.length} href={can(who, 'students') ? '/admin/crm/students' : undefined} />
        <StatCard label="Joined this month" value={students.filter((s) => s.status !== 'pending' && s.joined.startsWith(todayISO().slice(0, 7))).length} tone="#0F7A4E" />
        <StatCard label="Present today" value={present === null ? 'Not marked' : `${present}%`} href="/admin/crm/student-attendance" />
        <StatCard label="Absent today" value={marks.filter((m) => m.status === 'absent').length} tone="#B42318" href="/admin/crm/student-attendance" />
      </div>}

      {pending > 0 && can(who, 'students') && <Link href="/admin/crm/students" className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-[#F1DFA0] bg-[#FFFDF3] px-5 py-4 text-sm hover:border-[#D9B73C]"><span><b className="text-[#07133B]">{pending} new {pending === 1 ? 'admission' : 'admissions'} to verify</b><span className="block text-gray-600">Leads marked “Admission done” are waiting for the office.</span></span><span className="font-semibold text-[#0056D2]">Verify →</span></Link>}

      {/* Pipeline */}
      {seesLeads && <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
        <Link href="/admin/leads" className="bg-white rounded-xl p-4 border border-gray-100 hover:shadow-md transition"><div className="text-xs font-semibold text-[#07133B]">{scope === 'own' ? 'All my leads' : 'All leads'}</div><div className="text-2xl font-bold text-gray-900 mt-1">{leads.length}</div></Link>
        {stages.map((s) => (
          <Link key={s.value} title={s.hint} href={`/admin/leads?status=${s.value}`} className="bg-white rounded-xl p-4 border border-gray-100 hover:shadow-md transition">
            <div className="text-xs font-semibold" style={{ color: s.color }}>{s.label}</div>
            <div className="text-2xl font-bold text-gray-900 mt-1">{leads.filter((l) => l.status === s.value).length}</div>
          </Link>
        ))}
      </div>}

      {can(who, 'rep_fees') && seesBills && <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total billed" value={inr(billed)} href="/admin/crm/invoices" />
        <StatCard label="Collected" value={inr(collected)} hint={refunded ? `${inr(refunded)} refunded in all` : undefined} tone="#0F7A4E" href="/admin/crm/invoices?status=paid" />
        <StatCard label="Outstanding" value={inr(billed - collected)} tone="#B42318" href="/admin/crm/invoices?status=due" />
        <StatCard label="Collected this month" value={inr(thisMonth)} hint={leads.length ? `Conversion: ${Math.round((converted / leads.length) * 100)}% of leads` : undefined} tone="#6D28D9" />
      </div>}

      {(seesLeads || seesBills) && <div className="grid lg:grid-cols-[3fr_2fr] gap-4 mb-6 items-start">
        <Panel title={`To do today${todo.length ? ` (${todo.length})` : ''}`}>
          {todo.length === 0 ? <p className="px-5 py-8 text-sm text-gray-500 text-center">Nothing is due.</p> : (
            <div className="divide-y divide-gray-50">{todo.slice(0, 10).map((t) => (
              <Link key={t.key} href={t.href} className="px-5 py-3 flex items-center gap-3 hover:bg-gray-50">
                <span className="w-32 shrink-0 text-xs font-semibold text-[#B42318]">{t.what}</span>
                <span className="flex-1 min-w-0"><span className="block text-sm font-semibold text-gray-900 truncate">{t.who}</span><span className="block text-xs text-gray-500">{t.note}</span></span>
                <span className="text-xs text-gray-500 whitespace-nowrap">{fmtDate(t.date)}</span>
              </Link>
            ))}</div>
          )}
        </Panel>
        {scope === 'all' && <Panel title="Where leads come from">
          {sources.length === 0 ? <p className="px-5 py-8 text-sm text-gray-500 text-center">No leads yet.</p> : (
            <table className="w-full text-sm"><thead><tr className="text-xs text-gray-500 text-right"><th className="text-left px-5 py-2 font-semibold">Source</th><th className="font-semibold">Leads</th><th className="px-5 font-semibold">Converted</th></tr></thead>
              <tbody className="divide-y divide-gray-50">{sources.map((s) => <tr key={s.key} className="text-right"><td className="text-left px-5 py-2">{LEAD_SOURCES[s.key] ?? s.key}</td><td>{s.n}</td><td className="px-5">{s.won} ({Math.round((s.won / s.n) * 100)}%)</td></tr>)}</tbody></table>
          )}
        </Panel>}
      </div>}

      <div className="grid sm:grid-cols-2 gap-4 mb-6">
        {REPORT_AREAS.some((r) => can(who, r)) && <HubLink href="/admin/crm/reports" icon="📊" title="Reports" desc="Payments received and pending, income, expenses, leads, admissions" />}
        {seesLeads && <HubLink href="/admin/leads" icon="📋" title="Leads" desc={scope === 'own' ? 'Call the leads given to you and note what they said' : 'Stages, calls, follow-ups, sharing with the team'} count={leads.length} />}
        {scope === 'all' && <HubLink href="/admin/crm/lead-forms" icon="🔗" title="Lead forms" desc="Make a form, share its link or QR code, leads land here" />}
        {can(who, 'rep_leads') && <HubLink href="/admin/crm/calling" icon="📞" title="Calling report" desc="Who called how many, what is pending, admissions" />}
        {can(who, 'students') && <HubLink href="/admin/crm/students" icon="🧑‍🎓" title="Students" desc="Online and offline admissions, details, papers, books, ID cards" />}
        {can(who, 'students') && <HubLink href="/admin/crm/batches" icon="🏫" title="Batches & timetable" desc="Seats, rooms, teachers and weekly classes" />}
        {seesClasses && <HubLink href="/admin/crm/student-attendance" icon="✅" title="Student attendance" desc={can(who, 'students') ? 'Mark a batch, tell parents of absent students' : 'Mark a batch and see the whole month'} />}
        {seesClasses && <HubLink href="/admin/crm/tests" icon="📝" title="Tests" desc="Make a test, see what is ongoing and upcoming" />}
        {seesClasses && <HubLink href="/admin/crm/results" icon="🏆" title="Results" desc={can(who, 'students') ? 'Enter marks, ranks, send results to parents' : 'Enter marks and see ranks'} />}
        {can(who, 'students') && <HubLink href="/admin/crm/messages" icon="🔔" title="Notifications" desc="Tell students, parents or both, in the app and on WhatsApp" />}
        {seesBills && <HubLink href="/admin/crm/dues" icon="⏰" title="Fee dues" desc="Overdue and coming instalments, with reminders" />}
        {seesBills && <HubLink href="/admin/crm/invoices" icon="🧾" title="Invoices & Payments" desc="Create invoices, record cash/UPI/cheque payments, print" count={invoices.length} />}
        {seesBills && <HubLink href="/admin/crm/quotations" icon="📄" title="Quotations" desc="Fee proposals you can send and convert to invoices" count={quotations.length} />}
        {can(who, 'accounts') && <HubLink href="/admin/crm/accounts" icon="📒" title="Accounts" desc="Income, expenses, cash and bank balances, reports" />}
        {can(who, 'accounts') && <HubLink href="/admin/crm/salaries" icon="💰" title="Salaries" desc="Monthly salary from attendance, mark as paid" />}
        {can(who, 'attendance') && <HubLink href="/admin/crm/attendance" icon="🗓️" title="Staff attendance" desc="Mark today, see and print the monthly sheet" />}
        {who.admin && <HubLink href="/admin/crm/team" icon="👥" title="Team & access" desc="Add people, set their email and password, choose what they can open" />}
        {who.admin && <HubLink href="/admin/crm/settings" icon="⚙️" title="Billing settings" desc="Institute details, GST, bank, UPI and terms" />}
      </div>

      {seesBills && <Panel title="Recent invoices" action={<Link href="/admin/crm/invoices" className="text-sm font-semibold text-[#0056D2]">View all →</Link>}>
        {invoices.length === 0 ? <p className="px-5 py-8 text-sm text-gray-500 text-center">No invoices yet.</p> : (
          <div className="divide-y divide-gray-50">
            {invoices.slice(0, 6).map((i) => (
              <Link key={i.id} href={`/admin/crm/invoices/${i.id}`} className="px-5 py-3 flex items-center gap-3 hover:bg-gray-50">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-gray-900 truncate">{i.number} · {i.bill_name}</div>
                  <div className="text-xs text-gray-500">{fmtDate(i.date)}</div>
                </div>
                <div className="text-sm font-semibold text-gray-900">{inr(i.total)}</div>
                <Badge {...statusMeta(INVOICE_STATUSES, i.status)} />
              </Link>
            ))}
          </div>
        )}
      </Panel>}
    </div>
  );
}
