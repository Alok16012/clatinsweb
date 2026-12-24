import { Suspense } from 'react';
import { requirePage } from '@/lib/auth';
import { can } from '@/lib/access';
import { listStaffNames } from '@/lib/team';
import { loadCrm } from '@/lib/adminData';
import { lmsLink } from '@/lib/lms';
import { DbNotice } from '@/components/admin/AdminUI';
import LeadsClient from './LeadsClient';

export const dynamic = 'force-dynamic';

export default async function AdminLeadsPage() {
  const who = await requirePage('leads');
  const billing = can(who, 'billing');
  const [{ leads, invoices, quotations, warning }, team] = await Promise.all([
    loadCrm('leads', ...(billing ? ['invoices' as const, 'quotations' as const] : [])),
    listStaffNames().catch(() => []), // no team table yet: names can still be typed
  ]);

  return (
    <div className="max-w-7xl">
      <DbNotice message={warning} />
      <Suspense>
        <LeadsClient initialLeads={leads} invoices={invoices} quotations={quotations} lmsStudentsHref={can(who, 'lms') ? lmsLink('/admin/students') : ''} billing={billing} admission={can(who, 'students')} team={team.filter((m) => m.active).map((m) => m.name)} me={who.id ? who.name : ''} />
      </Suspense>
    </div>
  );
}
