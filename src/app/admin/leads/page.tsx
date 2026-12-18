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
  const { leads, warning } = await loadCrm('leads');

  return (
    <div className="max-w-7xl">
      <DbNotice message={warning} />
      <Suspense>
        <LeadsClient initialLeads={leads} lmsStudentsHref={lmsLink('/admin/students')} />
      </Suspense>
    </div>
  );
}
