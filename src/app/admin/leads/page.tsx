import { Suspense } from 'react';
import { requirePage } from '@/lib/auth';
import { can, leadScope } from '@/lib/access';
import { canOpenLead, leadPeople } from '@/lib/leadStore';
import { loadCrm } from '@/lib/adminData';
import { lmsLink } from '@/lib/lms';
import { DbNotice } from '@/components/admin/AdminUI';
import { syncLmsLeads } from '@/lib/lmsLeads';
import { listBatches } from '@/lib/studentStore';
import LeadsClient from './LeadsClient';

export const dynamic = 'force-dynamic';

export default async function AdminLeadsPage() {
  const who = await requirePage('leads', 'my_leads');
  const billing = can(who, 'billing'), all = leadScope(who) === 'all';
  const lms = await syncLmsLeads();
  const [{ leads: every, invoices, quotations, warning }, team, batches] = await Promise.all([
    loadCrm('leads', ...(billing ? ['invoices' as const, 'quotations' as const] : [])),
    all ? leadPeople().catch(() => []) : [],
    listBatches().catch(() => []),
  ]);

  const leads = every.filter((l) => canOpenLead(who, l));

  return (
    <div className="max-w-7xl">
      <DbNotice message={warning ?? (lms === 'setup' && who.admin ? 'App and LMS leads are waiting: run supabase/migrations/create_roles_app_leads.sql in the Supabase SQL Editor.' : undefined)} />
      {who.admin && (lms === 'off' || lms === 'error') && <p className="mb-4 rounded-xl border border-[#E5E9F2] bg-white px-4 py-3 text-sm text-gray-700">{lms === 'off' ? <>Leads from the app and LMS are not connected yet. Add <code className="font-mono text-xs">LMS_DATABASE_URL</code> in the hosting settings and they will come here by themselves.</> : 'The app / LMS database could not be reached just now, so its newest leads may be missing. It is tried again in 2 minutes.'}</p>}
      <Suspense>
        <LeadsClient initialLeads={leads} invoices={all ? invoices : invoices.filter((i) => leads.some((l) => l.id === i.lead_id))} quotations={all ? quotations : quotations.filter((q) => leads.some((l) => l.id === q.lead_id))} lmsStudentsHref={can(who, 'lms') ? lmsLink('/admin/students') : ''} billing={billing} admission={can(who, 'students')} all={all} team={team.map((m) => m.name)} sharing={team.some((m) => m.takes_leads)} batches={batches.map(({ id, name, course, active }) => ({ id, name, course, active }))} me={who.id ? who.name : ''} />
      </Suspense>
    </div>
  );
}
