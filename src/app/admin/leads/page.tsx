import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { loadCrm } from '@/lib/adminData';
import { getBatches } from '@/lib/getData';
import { DbNotice } from '@/components/admin/AdminUI';
import LeadsClient from './LeadsClient';

export const dynamic = 'force-dynamic';

export default async function AdminLeadsPage() {
  if (!(await isAuthenticated())) redirect('/admin/login');
  const [{ leads, warning }, batches] = await Promise.all([loadCrm('leads'), getBatches()]);
  const batchOptions = batches.map((b) => ({ slug: b.slug, name: b.name, courseSlug: b.courseSlug, fee: b.fee }));

  return (
    <div className="max-w-7xl">
      <DbNotice message={warning} />
      <Suspense>
        <LeadsClient initialLeads={leads} batches={batchOptions} />
      </Suspense>
    </div>
  );
}
