import { DbNotice, PageHeader } from '@/components/admin/AdminUI';
import { AppNotice } from '@/components/crm/ModeTabs';
import { requirePage } from '@/lib/auth';
import { loadTests } from '@/lib/testBook';
import TestsClient from './TestsClient';

export const dynamic = 'force-dynamic';

export default async function TestsPage() {
  const who = await requirePage('students', 'classes');
  const { noApp, warning, ...book } = await loadTests(who);
  return (
    <div className="max-w-7xl">
      <PageHeader eyebrow="CRM · Students" title="Tests" subtitle="Make offline tests, and see what is ongoing and upcoming, online and offline. Marks are under Results." />
      <DbNotice message={warning} />
      {noApp && <AppNotice {...noApp} />}
      <TestsClient {...book} admin={who.admin} />
    </div>
  );
}
