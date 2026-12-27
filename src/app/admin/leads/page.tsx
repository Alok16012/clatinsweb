import { Suspense } from 'react';
import { requirePage } from '@/lib/auth';
import { can, leadScope } from '@/lib/access';
import { canOpenLead, leadPeople } from '@/lib/leadStore';
import { loadCrm } from '@/lib/adminData';
import { lmsLink } from '@/lib/lms';
import { DbNotice } from '@/components/admin/AdminUI';
import LeadsClient from './LeadsClient';

export const dynamic = 'force-dynamic';

export default async function AdminLeadsPage() {
  const who = await requirePage('leads', 'my_leads');
  const billing = can(who, 'billing'), all = leadScope(who) === 'all';
  const [{ leads: every, invoices, quotations, warning }, team] = await Promise.all([
    loadCrm('leads', ...(billing ? ['invoices' as const, 'quotations' as const] : [])),
    all ? leadPeople().catch(() => []) : [],
  ]);

  const leads = every.filter((l) => canOpenLead(who, l));

  return (
    <div className="max-w-7xl">
      <DbNotice message={warning} />
      <Suspense>
        <LeadsClient initialLeads={leads} invoices={all ? invoices : invoices.filter((i) => leads.some((l) => l.id === i.lead_id))} quotations={all ? quotations : quotations.filter((q) => leads.some((l) => l.id === q.lead_id))} lmsStudentsHref={can(who, 'lms') ? lmsLink('/admin/students') : ''} billing={billing} admission={can(who, 'students')} all={all} team={team.map((m) => m.name)} sharing={team.some((m) => m.takes_leads)} me={who.id ? who.name : ''} />
      </Suspense>
    </div>
  );
}
