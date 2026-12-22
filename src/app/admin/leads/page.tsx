import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { loadCrm } from '@/lib/adminData';
import { lmsLink } from '@/lib/lms';
import { DbNotice } from '@/components/admin/AdminUI';
import LeadsClient from './LeadsClient';

export const dynamic = 'force-dynamic';

export default async function AdminLeadsPage() {
  if (!(await isAuthenticated())) redirect('/admin/login');
  const { leads, invoices, quotations, warning } = await loadCrm('leads', 'invoices', 'quotations');

  return (
    <div className="max-w-7xl">
      <DbNotice message={warning} />
      <Suspense>
        <LeadsClient initialLeads={leads} invoices={invoices} quotations={quotations} lmsStudentsHref={lmsLink('/admin/students')} />
      </Suspense>
    </div>
  );
}
