import { DbNotice, PageHeader } from '@/components/admin/AdminUI';
import { requirePage } from '@/lib/auth';
import { feeDues, lateFine, overdueAmount, type Invoice } from '@/lib/crm';
import { listInvoices, settingsOrDefault } from '@/lib/crmStore';
import { docPath } from '@/lib/docLink';
import { DELETED, parentPhone } from '@/lib/students';
import { allStudents, listBatches } from '@/lib/studentStore';
import { heldPayments, syncAppFirst } from '@/lib/appSync';
import DuesClient, { type DueRow } from './DuesClient';
import HeldPayments from './HeldPayments';

export const dynamic = 'force-dynamic';

export default async function DuesPage() {
  await requirePage('billing');
  await syncAppFirst();
  let invoices: Invoice[] = [], warning: string | undefined;
  try { invoices = await listInvoices(); } catch (e) { warning = (e as Error).message; }
  const [held, students, batches, inst] = await Promise.all([heldPayments(), allStudents().catch(() => []), listBatches().catch(() => []), settingsOrDefault()]);
  const rows: DueRow[] = invoices.flatMap((i) => {
    const dues = feeDues(i);
    if (!dues.length) return [];
    const s = students.find((x) => x.id === i.student_id);
    return [{ id: i.id, number: i.number, name: i.bill_name, phone: i.bill_phone || (s ? parentPhone(s) : ''), batch: batches.find((b) => b.id === s?.batch_id)?.name ?? '', dues, overdue: overdueAmount(i), fine: lateFine(i, inst), path: docPath('i', i.id), deleted: s?.status === DELETED.value }];
  });
  return (
    <div className="max-w-7xl">
      <PageHeader eyebrow="CRM · Fees" title="Fee dues" subtitle="Who has to pay, how much, and since when. Remind them on WhatsApp in one click." />
      <DbNotice message={warning} />
      <HeldPayments rows={held.map((h) => ({ ...h, number: invoices.find((i) => i.id === h.invoice_id)?.number ?? '' }))} />
      <DuesClient rows={rows} institute={inst.name} />
    </div>
  );
}
