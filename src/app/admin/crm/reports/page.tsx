import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { btnSecondary, DbNotice, inputCls, PageHeader, Panel } from '@/components/admin/AdminUI';
import PrintButton from '@/components/crm/PrintButton';
import { can, REPORT_AREAS } from '@/lib/access';
import { requirePage } from '@/lib/auth';
import { fmtDate } from '@/lib/crm';
import { pickPeriod, periods, type Period } from '@/lib/reports';
import { FeeCards, FeeChart, feeNumbers, FeesReport, MoneyCards, moneyNumbers, MoneyReport } from './money';
import { LeadCards, LeadChart, leadNumbers, LeadsReport, StaffReport, StudentCards, studentNumbers, StudentsReport } from './people';

export const dynamic = 'force-dynamic';

const TABS = [
  { key: 'fees', area: 'rep_fees', label: 'Fees' }, { key: 'money', area: 'rep_money', label: 'Income & expenses' }, { key: 'leads', area: 'rep_leads', label: 'Leads & calls' },
  { key: 'students', area: 'rep_students', label: 'Students' }, { key: 'staff', area: 'rep_staff', label: 'Staff' },
] as const;
type Key = (typeof TABS)[number]['key'];
const FULL: Record<Key, (a: { p: Period }) => Promise<ReactNode>> = { fees: FeesReport, money: MoneyReport, leads: LeadsReport, students: StudentsReport, staff: StaffReport };

/** The headline numbers of every report this person may see. */
const SUMMARY: { [K in Key]?: (p: Period) => Promise<ReactNode> } = {
  fees: async (p) => { const n = await feeNumbers(p); return <><FeeCards n={n} p={p} /><FeeChart n={n} p={p} /></>; },
  money: async (p) => <MoneyCards n={await moneyNumbers(p)} p={p} />,
  leads: async (p) => { const n = await leadNumbers(p); return <><LeadCards n={n} p={p} /><LeadChart n={n} p={p} /></>; },
  students: async (p) => <StudentCards n={await studentNumbers(p)} p={p} />,
};

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ tab?: string; period?: string; from?: string; to?: string }> }) {
  const who = await requirePage(...REPORT_AREAS), q = await searchParams, p = pickPeriod(q);
  const mine = TABS.filter((t) => can(who, t.area)), only = mine.length === 1 ? mine[0] : undefined;
  const tab = q.tab ? mine.find((t) => t.key === q.tab) : only;
  if (q.tab && !tab) redirect('/admin/crm/reports');
  const chosen = p.key === 'dates' ? `from=${p.from}&to=${p.to}` : `period=${p.key}`;
  const link = (key: string, when = chosen) => `/admin/crm/reports?${key ? `tab=${key}&` : ''}${when}`;

  // One report that cannot load (a missing table, say) does not hide the others.
  const problems = new Set<string>();
  const safe = async (fn: () => Promise<ReactNode>) => fn().catch((e) => { console.error('[reports]', e); problems.add(e instanceof Error ? e.message : 'Could not load this report'); return null; });
  const body = tab ? await safe(() => FULL[tab.key]({ p }))
    : await Promise.all(mine.filter((t) => SUMMARY[t.key]).map(async (t) => {
        const part = await safe(() => SUMMARY[t.key]!(p));
        return part && <section key={t.key} className="space-y-4"><div className="flex items-end justify-between gap-3"><h2 className="text-lg font-bold text-[#07133B]">{t.label}</h2><Link href={link(t.key)} className="text-sm font-semibold text-[#0056D2] print:hidden">Full report →</Link></div>{part}</section>;
      }));
  const pill = (on: boolean) => `px-3.5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap ${on ? 'bg-[#0056D2] text-white' : 'bg-white border border-[#E5E9F2] text-gray-700 hover:border-[#B8D0FF]'}`;

  return (
    <div className="max-w-7xl">
      <PageHeader eyebrow="CRM" title={tab ? `${tab.label} report` : 'Reports'} subtitle={`${p.label}: ${p.from === p.to ? fmtDate(p.from) : `${fmtDate(p.from)} to ${fmtDate(p.to)}`}`} actions={<div className="print:hidden"><PrintButton /></div>} />
      {!only && <nav aria-label="Reports" className="print:hidden mb-4 flex gap-1 overflow-x-auto border-b border-[#E5E9F2]">{[{ key: '', label: 'Overview' }, ...mine].map((t) => { const on = (tab?.key ?? '') === t.key; return <Link key={t.key} href={link(t.key)} aria-current={on ? 'page' : undefined} className={`px-4 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 ${on ? 'border-[#0056D2] text-[#0056D2]' : 'border-transparent text-gray-600 hover:text-[#07133B]'}`}>{t.label}</Link>; })}</nav>}
      <div className="print:hidden mb-6 flex flex-wrap items-center gap-2">
        {periods().map((x) => <Link key={x.key} href={link(tab?.key ?? '', `period=${x.key}`)} aria-current={x.key === p.key ? 'true' : undefined} className={pill(x.key === p.key)}>{x.label}</Link>)}
        <form action="/admin/crm/reports" className="flex flex-wrap items-center gap-2">
          {tab && <input type="hidden" name="tab" value={tab.key} />}
          <input key={`f${p.from}`} aria-label="From" type="date" name="from" required defaultValue={p.from} className={`${inputCls} !w-auto !py-2`} /><span className="text-sm text-gray-500">to</span><input key={`t${p.to}`} aria-label="To" type="date" name="to" required defaultValue={p.to} className={`${inputCls} !w-auto !py-2`} />
          <button className={`${btnSecondary} !py-2`}>Show</button>
        </form>
      </div>
      {[...problems].map((m) => <DbNotice key={m} message={m} />)}
      {tab ? body : <div className="space-y-10">{body}{mine.some((t) => t.key === 'staff') && <Panel title="Staff" action={<Link href={link('staff')} className="text-sm font-semibold text-[#0056D2] print:hidden">Full report →</Link>}><p className="px-5 py-4 text-sm text-gray-600">Attendance, leave and work done by each person.</p></Panel>}</div>}
    </div>
  );
}
