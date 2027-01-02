import { DbNotice, PageHeader } from '@/components/admin/AdminUI';
import { AppNotice } from '@/components/crm/ModeTabs';
import { requirePage } from '@/lib/auth';
import { MODES } from '@/lib/students';
import { loadTests } from '@/lib/testBook';
import ResultsClient from './ResultsClient';

export const dynamic = 'force-dynamic';

export default async function ResultsPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const who = await requirePage('students', 'classes');
  const { show } = await searchParams, { noApp, warning, ...book } = await loadTests(who);
  return (
    <div className="max-w-7xl">
      <PageHeader eyebrow="CRM · Students" title="Results" subtitle="Enter marks for offline tests and see the results of every test. Ranks are worked out by themselves." />
      <DbNotice message={warning} />
      {noApp && <AppNotice {...noApp} />}
      <ResultsClient {...book} start={MODES.find((m) => m.value === show)?.value ?? 'all'} />
    </div>
  );
}
