export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { getRow, normalizeQuotation, settingsOrDefault } from '@/lib/crmStore';
import type { Quotation } from '@/lib/crm';
import { QuotationDocument } from '@/components/crm/BillDocument';
import PrintButton from '@/components/crm/PrintButton';

type Props = { params: Promise<{ id: string }> };
const load = async (id: string) => { const r = await getRow<Quotation>('quotations', Number(id)).catch(() => null); return r ? normalizeQuotation(r) : null; };

export async function generateMetadata({ params }: Props) {
  if (!(await isAuthenticated())) return {};
  const q = await load((await params).id);
  return { title: q ? `${q.number} ${q.bill_name}` : 'Quotation' };
}

export default async function PrintQuotation({ params }: Props) {
  if (!(await isAuthenticated())) redirect('/admin/login');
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
