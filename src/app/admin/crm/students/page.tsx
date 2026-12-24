import { DbNotice, PageHeader, StatCard } from '@/components/admin/AdminUI';
import { can } from '@/lib/access';
import { requirePage } from '@/lib/auth';
import { todayISO } from '@/lib/crm';
import { getRow, normalizeLead } from '@/lib/crmStore';
import type { Batch, Student } from '@/lib/students';
import { listBatches, listStudents } from '@/lib/studentStore';
import StudentsClient from './StudentsClient';

export const dynamic = 'force-dynamic';

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ lead?: string; batch?: string }> }) {
  const who = await requirePage('students');
  const q = await searchParams;
  let students: Student[] = [], batches: Batch[] = [], warning: string | undefined;
  try { [students, batches] = await Promise.all([listStudents(), listBatches()]); } catch (e) { warning = (e as Error).message; }
  const raw = Number(q.lead) && can(who, 'leads') ? await getRow<Record<string, unknown>>('leads', Number(q.lead)).catch(() => null) : null;
  const lead = raw && !students.some((s) => s.lead_id === Number(raw.id)) ? normalizeLead(raw) : null;
  const active = students.filter((s) => s.status === 'active'), month = todayISO().slice(0, 7);
  return (
    <div className="max-w-7xl">
      <PageHeader eyebrow="CRM · Offline students" title="Students" subtitle="Everyone who studies at the centre. Online students stay in the LMS." />
      <DbNotice message={warning} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Studying now" value={active.length} />
        <StatCard label="Joined this month" value={students.filter((s) => s.joined.startsWith(month)).length} tone="#0F7A4E" />
        <StatCard label="Left this month" value={students.filter((s) => s.status === 'left' && s.left_on.startsWith(month)).length} tone="#B42318" />
        <StatCard label="Without a batch" value={active.filter((s) => !s.batch_id).length} tone="#A1450F" />
      </div>
      <StudentsClient students={students} batches={batches} startBatch={Number(q.batch) || 0}
        lead={lead && { lead_id: lead.id, name: lead.name, phone: lead.phone, email: lead.email, address: lead.city, target: lead.exam, notes: lead.program ? `Interested in: ${lead.program}` : '' }} />
    </div>
  );
}
