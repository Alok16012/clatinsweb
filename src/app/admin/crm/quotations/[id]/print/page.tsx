export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSession, requirePage } from '@/lib/auth';
import { can } from '@/lib/access';
import { getRow, normalizeQuotation, settingsOrDefault } from '@/lib/crmStore';
import type { Quotation } from '@/lib/crm';
import { QuotationDocument } from '@/components/crm/BillDocument';
import PrintButton from '@/components/crm/PrintButton';

type Props = { params: Promise<{ id: string }> };
const load = async (id: string) => { const r = await getRow<Quotation>('quotations', Number(id)).catch(() => null); return r ? normalizeQuotation(r) : null; };

export async function generateMetadata({ params }: Props) {
  const who = await getSession();
  if (!who || !can(who, 'billing')) return {};
  const q = await load((await params).id);
  return { title: q ? `${q.number} ${q.bill_name}` : 'Quotation' };
}

export default async function PrintQuotation({ params }: Props) {
  await requirePage('billing');
  const [q, s] = await Promise.all([load((await params).id), settingsOrDefault()]);
  if (!q) notFound();
  return (
    <div className="mx-auto max-w-[210mm]">
      <div className="print:hidden flex items-center justify-between mb-4">
        <Link href={`/admin/crm/quotations/${q.id}`} className="text-sm font-semibold text-gray-500 hover:text-[#0056D2]">← Back to quotation</Link>
        <PrintButton />
      </div>
      <QuotationDocument q={q} s={s} />
    </div>
  );
}
