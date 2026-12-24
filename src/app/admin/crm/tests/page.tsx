import { DbNotice, PageHeader } from '@/components/admin/AdminUI';
import { requirePage } from '@/lib/auth';
import type { Batch, OfflineTest, TestMark } from '@/lib/students';
import { listBatches, listTestMarks, listTests } from '@/lib/studentStore';
import TestsClient from './TestsClient';

export const dynamic = 'force-dynamic';

export default async function TestsPage() {
  const who = await requirePage('students', 'classes');
  let tests: OfflineTest[] = [], marks: TestMark[] = [], batches: Batch[] = [], warning: string | undefined;
  try { [tests, marks, batches] = await Promise.all([listTests(), listTestMarks(), listBatches()]); } catch (e) { warning = (e as Error).message; }
  const rows = tests.map((t) => { const m = marks.filter((x) => x.test_id === t.id); return { ...t, taken: m.length, best: m.length ? Math.max(...m.map((x) => x.total)) : null, average: m.length ? Math.round((m.reduce((s, x) => s + x.total, 0) / m.length) * 10) / 10 : null }; });
  return (
    <div className="max-w-7xl">
      <PageHeader eyebrow="CRM · Offline students" title="Tests & results" subtitle="Tests written at the centre. Ranks are worked out by themselves." />
      <DbNotice message={warning} />
      <TestsClient tests={rows} batches={batches.map((b) => ({ id: b.id, name: b.name, active: b.active }))} admin={who.admin} />
    </div>
  );
}
