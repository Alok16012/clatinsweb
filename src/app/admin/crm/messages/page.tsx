import { DbNotice, PageHeader } from '@/components/admin/AdminUI';
import { requirePage } from '@/lib/auth';
import { settingsOrDefault } from '@/lib/crmStore';
import { websitePrograms } from '@/lib/listStore';
import { placeOf, placeOptions } from '@/lib/places';
import type { Batch, Student } from '@/lib/students';
import { listBatches, listStudents } from '@/lib/studentStore';
import MessagesClient from './MessagesClient';

export const dynamic = 'force-dynamic';

export default async function NotificationsPage() {
  await requirePage('students');
  let batches: Batch[] = [], students: Student[] = [], warning: string | undefined;
  try { [batches, students] = await Promise.all([listBatches(), listStudents()]); } catch (e) { warning = (e as Error).message; }
  const inst = await settingsOrDefault(), options = placeOptions(await websitePrograms().catch(() => []), batches.filter((b) => b.active));
  return (
    <div className="max-w-6xl">
      <PageHeader eyebrow="CRM · Students" title="Notifications" subtitle="Write once, then send it to students, parents or both: in the app in one click, or on WhatsApp one by one." />
      <DbNotice message={warning} />
      <MessagesClient institute={inst.name} options={options}
        people={students.filter((s) => s.status === 'active').map((s) => ({ id: s.id, name: s.name, roll: s.roll, place: placeOf(options, s), parent: s.guardian_name, parentPhone: s.guardian_phone, phone: s.phone }))} />
    </div>
  );
}
