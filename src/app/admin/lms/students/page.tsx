export const dynamic = 'force-dynamic';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { getBatches } from '@/lib/getData';
import { loadCrm } from '@/lib/adminData';
import { DbNotice } from '@/components/admin/AdminUI';
import StudentsClient from './StudentsClient';

export default async function StudentsPage() {
  if (!(await isAuthenticated())) redirect('/admin/login');
  const [{ students, invoices, warning }, batches] = await Promise.all([loadCrm('students', 'invoices'), getBatches()]);
  const options = batches.map((b) => ({ slug: b.slug, name: b.name, courseSlug: b.courseSlug, fee: b.fee }));
  return (
    <div className="max-w-7xl">
      <DbNotice message={warning} />
      <Suspense><StudentsClient initial={students} batches={options} invoices={invoices} /></Suspense>
    </div>
  );
}
