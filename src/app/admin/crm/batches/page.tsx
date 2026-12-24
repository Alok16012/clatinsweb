import { DbNotice, PageHeader } from '@/components/admin/AdminUI';
import { requirePage } from '@/lib/auth';
import { getBatches } from '@/lib/getData';
import type { Batch } from '@/lib/students';
import { listBatches, listStudentNames } from '@/lib/studentStore';
import { listStaffNames } from '@/lib/team';
import BatchesClient from './BatchesClient';

export const dynamic = 'force-dynamic';

export default async function BatchesPage() {
  await requirePage('students');
  let batches: Batch[] = [], strength: Record<number, number> = {}, warning: string | undefined;
  try {
    const [b, students] = await Promise.all([listBatches(), listStudentNames()]);
    batches = b;
    strength = Object.fromEntries(b.map((x) => [x.id, students.filter((s) => s.batch_id === x.id && s.status === 'active').length]));
  } catch (e) { warning = (e as Error).message; }
  const [teachers, courses] = await Promise.all([listStaffNames().catch(() => []), getBatches().catch(() => [])]);
  return (
    <div className="max-w-7xl">
      <div className="print:hidden"><PageHeader eyebrow="CRM · Offline students" title="Batches & timetable" subtitle="Classroom batches, seats and the weekly class timetable." /><DbNotice message={warning} /></div>
      <BatchesClient batches={batches} strength={strength} teachers={teachers.filter((t) => t.active).map((t) => t.name)} courses={courses.map((c) => c.name)} />
    </div>
  );
}
