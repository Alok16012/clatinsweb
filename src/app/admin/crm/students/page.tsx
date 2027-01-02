import { DbNotice, PageHeader, StatCard } from '@/components/admin/AdminUI';
import { requirePage } from '@/lib/auth';
import { todayISO } from '@/lib/crm';
import { findLead } from '@/lib/leadStore';
import { DELETED, type Batch, type Student } from '@/lib/students';
import { allStudents, listBatches } from '@/lib/studentStore';
import { listInvoices, listLeads } from '@/lib/crmStore';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { syncApp } from '@/lib/appSync';
import { AppNotice } from '@/components/crm/ModeTabs';
import { batchChoices, sameText } from '@/lib/lists';
import { appConnected } from '@/lib/lmsStudents';
import { everyone } from '@/lib/people';
import type { StudentDraft } from './StudentForm';
import { can } from '@/lib/access';
import StudentsClient from './StudentsClient';
import VerifyPanel, { type Waiting } from './VerifyPanel';

export const dynamic = 'force-dynamic';

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ lead?: string; app?: string; batch?: string }> }) {
  const who = await requirePage('students');
  after(() => syncApp());
  const q = await searchParams;
  const billing = can(who, 'billing');
  let students: Student[] = [], deleted: Student[] = [], batches: Batch[] = [], warning: string | undefined;
  try { [students, batches] = await Promise.all([allStudents(), listBatches()]); deleted = students.filter((s) => s.status === DELETED.value); students = students.filter((s) => s.status !== DELETED.value); } catch (e) { warning = (e as Error).message; }
  const found = q.lead ? await findLead(who, q.lead).catch(() => null) : null;
  const known = found && students.find((s) => s.lead_id === found.id);
  if (known && known.status !== 'pending') redirect(`/admin/crm/students/${known.id}`);
  const lead = known ? null : found;
  const pending = students.filter((s) => s.status === 'pending');
  const from = pending.length ? new Map((await listLeads().catch(() => [])).map((l) => [l.id, l])) : null;
  const last10 = (p: string) => p.replace(/\D/g, '').slice(-10);
  const waiting: Waiting[] = pending.map((s) => {
    const l = s.lead_id ? from?.get(s.lead_id) : undefined, twin = students.find((x) => x.status !== 'pending' && s.phone && [x.phone, x.guardian_phone].some((p) => p && last10(p) === last10(s.phone)));
    return { student: s, by: l?.assigned_to ?? '', details: l?.details ?? {}, twin: twin ? `${twin.name} (${twin.roll})` : '', billed: '' };
  });
  const { people, programs, app } = await everyone(students, batches, deleted);
  const fromApp = q.app ? people.find((p) => p.app_id === q.app && !p.id) : undefined;
  const bills = billing && (lead || pending.length) ? await listInvoices().catch(() => []) : [];
  const billed = (leadId: number | null) => (leadId && bills.find((i) => i.lead_id === leadId && i.status !== 'cancelled')?.number) || '';
  for (const w of waiting) w.billed = billed(w.student.lead_id);
  const batchName = lead ? lead.details.batch || (batchChoices(programs).some((o) => o.value === lead.program) ? lead.program : '') : '';
  const start: StudentDraft | null = lead ? { lead_id: lead.id, batch_name: batchName, fee: lead.details.fee_agreed || String(programs.find((o) => o.value === batchName)?.rate ?? ''), billed: billed(lead.id), name: lead.name, phone: lead.phone, email: lead.email, address: lead.city, target: lead.exam, guardian_name: lead.details.guardian_name, guardian_phone: lead.details.guardian_phone, school: [lead.details.school, lead.details.class].filter(Boolean).join(', '), notes: lead.program ? `Interested in: ${lead.program}` : '' }
    : fromApp ? { name: fromApp.name, phone: fromApp.phone, email: fromApp.email, joined: fromApp.joined, batch_name: batchChoices(programs).find((o) => fromApp.batches.some((b) => sameText(b, o.value)))?.value ?? '' } : null;
  const active = people.filter((s) => s.status === 'active'), month = todayISO().slice(0, 7);
  return (
    <div className="max-w-7xl">
      <PageHeader eyebrow="CRM · Students" title="Students" subtitle="Every admission in one list: at the centre and in the app." />
      <DbNotice message={warning} />
      {!app && <AppNotice connected={appConnected()} admin={who.admin} />}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Studying now" value={active.length} hint={`${active.filter((s) => s.offline).length} offline, ${active.filter((s) => s.online).length} online`} />
        <StatCard label="Joined this month" value={people.filter((s) => s.status !== 'pending' && s.joined.startsWith(month)).length} tone="#0F7A4E" />
        <StatCard label="Left this month" value={students.filter((s) => s.status === 'left' && s.left_on.startsWith(month)).length} tone="#B42318" />
        <StatCard label="Without a batch" value={active.filter((s) => !s.batches.length).length} tone="#A1450F" />
      </div>
      <VerifyPanel waiting={waiting} batches={batches} billing={billing} />
      <StudentsClient students={people} deleted={deleted.map((s) => ({ ...s, app_id: '', online: false, offline: true, batches: batches.filter((b) => b.id === s.batch_id).map((b) => b.name) }))} batches={batches} billing={billing} startBatch={q.batch ?? ''} start={start} />
    </div>
  );
}
