import { DbNotice, PageHeader } from '@/components/admin/AdminUI';
import { requirePage } from '@/lib/auth';
import { feeDues, overdueAmount, type Invoice } from '@/lib/crm';
import { listInvoices, settingsOrDefault } from '@/lib/crmStore';
import { docPath } from '@/lib/docLink';
import { parentPhone } from '@/lib/students';
import { listBatches, listStudents } from '@/lib/studentStore';
import DuesClient, { type DueRow } from './DuesClient';

export const dynamic = 'force-dynamic';

export default async function DuesPage() {
  await requirePage('billing');
  let invoices: Invoice[] = [], warning: string | undefined;
  try { invoices = await listInvoices(); } catch (e) { warning = (e as Error).message; }
  const [students, batches, inst] = await Promise.all([listStudents().catch(() => []), listBatches().catch(() => []), settingsOrDefault()]);
  const rows: DueRow[] = invoices.flatMap((i) => {
    const dues = feeDues(i);
    if (!dues.length) return [];
    const s = students.find((x) => x.id === i.student_id);
    return [{ id: i.id, number: i.number, name: i.bill_name, phone: i.bill_phone || (s ? parentPhone(s) : ''), batch: batches.find((b) => b.id === s?.batch_id)?.name ?? '', dues, overdue: overdueAmount(i), path: docPath('i', i.id) }];
  });
  return (
    <div className="max-w-7xl">
      <PageHeader eyebrow="CRM · Fees" title="Fee dues" subtitle="Who has to pay, how much, and since when. Remind them on WhatsApp in one click." />
      <DbNotice message={warning} />
      <DuesClient rows={rows} institute={inst.name} />
    </div>
  );
}
