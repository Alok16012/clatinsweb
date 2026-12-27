import Link from 'next/link';
import { DbNotice, PageHeader, StatCard } from '@/components/admin/AdminUI';
import { requirePage } from '@/lib/auth';
import { followUpDue, isClosedLead, todayISO, type Activity, type CrmLead } from '@/lib/crm';
import { listLeads, listRows } from '@/lib/crmStore';
import { leadPeople } from '@/lib/leadStore';

export const dynamic = 'force-dynamic';

const PERIODS = [{ value: 'today', label: 'Today', from: 0 }, { value: 'week', label: 'Last 7 days', from: -6 }, { value: 'month', label: 'Last 30 days', from: -29 }];

/** Who is calling, what is waiting, and what came of it. */
export default async function CallingPage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  await requirePage('rep_leads');
  const wanted = (await searchParams).period, period = PERIODS.find((p) => p.value === wanted) ?? PERIODS[0];
  const since = new Date(`${todayISO(period.from)}T00:00:00+05:30`).toISOString();
  let leads: CrmLead[] = [], log: Activity[] = [], warning: string | undefined;
  try { [leads, log] = await Promise.all([listLeads(), listRows<Activity>('crm_activities', { column: 'created_at', from: since, to: '9999-12-31' })]); } catch (e) { warning = (e as Error).message; }
  const team = (await leadPeople().catch(() => [])).map((m) => m.name);
  const names = [...new Set([...team, ...leads.map((l) => l.assigned_to)])].filter(Boolean);
  const admitted = (a: Activity) => a.type === 'Status' && (/→ Admission done$/.test(a.text) || a.text.startsWith('Converted automatically'));
  const owner = new Map(leads.map((l) => [l.id, l.assigned_to]));
  // One admission per lead, even if its stage was moved back and forth.
  const wonIds = new Set(log.filter(admitted).map((a) => Number(a.lead_id)).filter((id) => leads.some((l) => l.id === id && l.status === 'converted')));
  const row = (name: string, mine: CrmLead[], calls: Activity[]) => ({
    name, open: mine.filter((l) => !isClosedLead(l.status)).length, fresh: mine.filter((l) => l.status === 'new').length, due: mine.filter((l) => followUpDue(l)).length,
    calls: calls.length, talked: calls.filter((c) => c.text === 'Talked').length, won: [...wonIds].filter((id) => (owner.get(id) ?? '') === (name === 'Nobody' ? '' : name)).length,
  });
  const calls = log.filter((a) => a.type === 'Call');
  const rows = names.map((n) => row(n, leads.filter((l) => l.assigned_to === n), calls.filter((c) => c.by_name === n))).sort((a, b) => b.calls - a.calls || a.name.localeCompare(b.name));
  const nobody = row('Nobody', leads.filter((l) => !l.assigned_to), []);
  const others = calls.filter((c) => !names.includes(c.by_name ?? '')).length;

  return (
    <div className="max-w-6xl">
      <PageHeader eyebrow="CRM" title="Calling report" subtitle="Who called, what is still waiting, and how many joined."
        actions={PERIODS.map((p) => <Link key={p.value} href={`/admin/crm/calling?period=${p.value}`} aria-current={p === period ? 'page' : undefined} className={`px-4 py-2.5 rounded-xl text-sm font-semibold ${p === period ? 'bg-[#0056D2] text-white' : 'bg-white border border-[#E5E9F2] text-gray-700'}`}>{p.label}</Link>)} />
      <DbNotice message={warning} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label={`Calls, ${period.label.toLowerCase()}`} value={calls.length} />
        <StatCard label={`Admissions, ${period.label.toLowerCase()}`} value={wonIds.size} tone="#0F7A4E" />
        <StatCard label="Follow-ups due now" value={leads.filter((l) => followUpDue(l)).length} tone="#B42318" href="/admin/leads?view=followups" />
        <StatCard label="Not given to anyone" value={nobody.open} tone="#A1450F" />
      </div>
      <div className="bg-white rounded-2xl border border-[#E5E9F2] overflow-x-auto">
        <table className="w-full text-sm min-w-[760px]">
          <thead><tr className="text-xs text-gray-500 border-b border-gray-100 text-right"><th className="px-4 py-3 font-semibold text-left">Person</th>{['Calls', 'Talked', 'Admissions', 'Open leads', 'Never called', 'Follow-ups due'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-gray-50">
            {rows.length === 0 && nobody.open === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-gray-500">No leads or telecallers yet.</td></tr>}
            {[...rows, ...(nobody.open ? [nobody] : [])].map((r) => <tr key={r.name} className="text-right tabular-nums"><td className="px-4 py-3 text-left font-semibold text-gray-900">{r.name}{r !== nobody && !team.includes(r.name) && <span className="block text-xs font-normal text-gray-500">Cannot open leads now</span>}</td><td className="px-4 py-3">{r.calls}</td><td className="px-4 py-3">{r.talked}</td><td className="px-4 py-3">{r.won}</td><td className="px-4 py-3">{r.open}</td><td className="px-4 py-3">{r.fresh}</td><td className={`px-4 py-3 ${r.due ? 'font-semibold text-[#B42318]' : ''}`}>{r.due}</td></tr>)}
          </tbody>
        </table>
      </div>
      {others > 0 && <p className="mt-2 text-xs text-gray-500">{others} more calls were logged by the main admin or people who have left.</p>}
      <p className="mt-2 text-xs text-gray-500">Calls count when the result is tapped in a lead (Talked, Not answering …) or a call is logged in its activity.</p>
    </div>
  );
}
