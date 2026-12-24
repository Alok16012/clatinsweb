import { DbNotice, PageHeader } from '@/components/admin/AdminUI';
import { requirePage } from '@/lib/auth';
import { settingsOrDefault } from '@/lib/crmStore';
import { parentPhone, type Batch, type Student } from '@/lib/students';
import { listBatches, listStudents } from '@/lib/studentStore';
import MessagesClient from './MessagesClient';

export const dynamic = 'force-dynamic';

export default async function MessagesPage() {
  await requirePage('students');
  let batches: Batch[] = [], students: Student[] = [], warning: string | undefined;
  try { [batches, students] = await Promise.all([listBatches(), listStudents()]); } catch (e) { warning = (e as Error).message; }
  const inst = await settingsOrDefault();
  return (
    <div className="max-w-6xl">
      <PageHeader eyebrow="CRM · Offline students" title="Message parents" subtitle="Write once, then open WhatsApp for each parent with the message ready to send." />
      <DbNotice message={warning} />
      <MessagesClient institute={inst.name} batches={batches.filter((b) => b.active).map((b) => ({ id: b.id, name: b.name }))}
        people={students.filter((s) => s.status === 'active').map((s) => ({ id: s.id, name: s.name, batch_id: s.batch_id, parent: s.guardian_name, phone: parentPhone(s), own: s.phone }))} />
    </div>
  );
}
