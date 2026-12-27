import { DbNotice, PageHeader, StatCard } from '@/components/admin/AdminUI';
import { requirePage } from '@/lib/auth';
import { todayISO } from '@/lib/crm';
import { findLead } from '@/lib/leadStore';
import type { Batch, Student } from '@/lib/students';
import { listBatches, listStudents } from '@/lib/studentStore';
import { listLeads } from '@/lib/crmStore';
import { redirect } from 'next/navigation';
import { can } from '@/lib/access';
import StudentsClient from './StudentsClient';
import VerifyPanel, { type Waiting } from './VerifyPanel';

export const dynamic = 'force-dynamic';

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ lead?: string; batch?: string }> }) {
  const who = await requirePage('students');
  const q = await searchParams;
  let students: Student[] = [], batches: Batch[] = [], warning: string | undefined;
  try { [students, batches] = await Promise.all([listStudents(), listBatches()]); } catch (e) { warning = (e as Error).message; }
  const found = q.lead ? await findLead(who, q.lead).catch(() => null) : null;
  const known = found && students.find((s) => s.lead_id === found.id);
  if (known && known.status !== 'pending') redirect(`/admin/crm/students/${known.id}`);
  const lead = known ? null : found;
  const pending = students.filter((s) => s.status === 'pending');
  const from = pending.length ? new Map((await listLeads().catch(() => [])).map((l) => [l.id, l])) : null;
  const last10 = (p: string) => p.replace(/\D/g, '').slice(-10);
  const waiting: Waiting[] = pending.map((s) => {
    const l = s.lead_id ? from?.get(s.lead_id) : undefined, twin = students.find((x) => x.status !== 'pending' && s.phone && [x.phone, x.guardian_phone].some((p) => p && last10(p) === last10(s.phone)));
    return { student: s, by: l?.assigned_to ?? '', details: l?.details ?? {}, twin: twin ? `${twin.name} (${twin.roll})` : '' };
  });
  const active = students.filter((s) => s.status === 'active'), month = todayISO().slice(0, 7);
  return (
    <div className="max-w-7xl">
      <PageHeader eyebrow="CRM · Offline students" title="Students" subtitle="Everyone who studies at the centre. Online students stay in the LMS." />
      <DbNotice message={warning} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Studying now" value={active.length} />
        <StatCard label="Joined this month" value={students.filter((s) => s.status !== 'pending' && s.joined.startsWith(month)).length} tone="#0F7A4E" />
        <StatCard label="Left this month" value={students.filter((s) => s.status === 'left' && s.left_on.startsWith(month)).length} tone="#B42318" />
        <StatCard label="Without a batch" value={active.filter((s) => !s.batch_id).length} tone="#A1450F" />
      </div>
      <VerifyPanel waiting={waiting} batches={batches} billing={can(who, 'billing')} />
      <StudentsClient students={students} batches={batches} startBatch={Number(q.batch) || 0}
        lead={lead && { lead_id: lead.id, name: lead.name, phone: lead.phone, email: lead.email, address: lead.city, target: lead.exam, guardian_name: lead.details.guardian_name, guardian_phone: lead.details.guardian_phone, school: [lead.details.school, lead.details.class].filter(Boolean).join(', '), notes: lead.program ? `Interested in: ${lead.program}` : '' }} />
    </div>
  );
}
