export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSession, requirePage } from '@/lib/auth';
import { can } from '@/lib/access';
import { getRow, normalizeInvoice, settingsOrDefault } from '@/lib/crmStore';
import type { Invoice } from '@/lib/crm';
import { InvoiceDocument, ReceiptDocument, RefundDocument } from '@/components/crm/BillDocument';
import { invoicePlace } from '@/lib/invoicePlace';
import PrintButton from '@/components/crm/PrintButton';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ receipt?: string }> };
const load = async (id: string) => { const r = await getRow<Invoice>('invoices', Number(id)).catch(() => null); return r ? normalizeInvoice(r) : null; };

export async function generateMetadata({ params, searchParams }: Props) {
  const who = await getSession();
  if (!who || !can(who, 'billing')) return {};
  const [inv, { receipt }] = [await load((await params).id), await searchParams];
  return { title: inv ? `${receipt ?? inv.number} ${inv.bill_name}` : 'Invoice' };
}

export default async function PrintInvoice({ params, searchParams }: Props) {
  await requirePage('billing');
  const { id } = await params;
  const { receipt } = await searchParams;
  const [inv, s] = await Promise.all([load(id), settingsOrDefault()]);
  if (!inv) notFound();
  const payment = receipt ? inv.payments.find((p) => p.receipt === receipt) : undefined;
  const refund = receipt ? inv.refunds?.find((r) => r.voucher === receipt) : undefined;
  if (receipt && !payment && !refund) notFound();

  return (
    <div className="mx-auto max-w-[210mm]">
      <div className="print:hidden flex items-center justify-between mb-4">
        <Link href={`/admin/crm/invoices/${inv.id}`} className="text-sm font-semibold text-gray-500 hover:text-[#0056D2]">← Back to invoice</Link>
        <PrintButton />
      </div>
      {refund ? <RefundDocument inv={inv} r={refund} s={s} /> : payment ? <ReceiptDocument inv={inv} p={payment} s={s} /> : <InvoiceDocument inv={inv} s={s} place={await invoicePlace(inv)} />}
    </div>
  );
}
