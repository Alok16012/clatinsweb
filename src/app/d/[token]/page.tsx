export const dynamic = 'force-dynamic';
import { notFound } from 'next/navigation';
import { getRow, normalizeInvoice, normalizeQuotation, settingsOrDefault } from '@/lib/crmStore';
import { readDocToken } from '@/lib/docLink';
import type { Invoice, Quotation } from '@/lib/crm';
import { InvoiceDocument, QuotationDocument } from '@/components/crm/BillDocument';
import SalarySlip from '@/components/crm/SalarySlip';
import { salarySlip } from '@/lib/accounts';
import { monthLabel } from '@/lib/office';
import { invoicePlace } from '@/lib/invoicePlace';
import PrintButton from '@/components/crm/PrintButton';

type Props = { params: Promise<{ token: string }> };

async function load(token: string) {
  const ref = readDocToken(token);
  if (!ref) return null;
  if (ref.kind === 's') { const d = await salarySlip(ref.id); return d && { kind: 's' as const, ...d, doc: { number: `Salary slip ${monthLabel(d.entry.salary_month)}` } }; }
  if (ref.kind === 'i') { const r = await getRow<Invoice>('invoices', ref.id); return r ? { kind: 'i' as const, doc: normalizeInvoice(r) } : null; }
  const r = await getRow<Quotation>('quotations', ref.id);
  return r ? { kind: 'q' as const, doc: normalizeQuotation(r) } : null;
}

export async function generateMetadata({ params }: Props) {
  const d = await load((await params).token);
  return { title: d ? `${d.doc.number} | CLATians` : 'Not found', description: '', robots: { index: false, follow: false }, openGraph: null, twitter: null };
}

/** What a student, parent or team member opens from WhatsApp or email. */
export default async function SharedDocument({ params }: Props) {
  const [d, s] = await Promise.all([load((await params).token), settingsOrDefault()]);
  if (!d) notFound();
  return (
    <main className="min-h-screen bg-[#F2F3F8] p-3 sm:p-8 print:bg-white print:p-0">
      <div className="print:hidden mx-auto mb-4 flex max-w-[210mm] justify-end"><PrintButton /></div>
      {d.kind === 'i' ? <InvoiceDocument inv={d.doc} s={s} place={await invoicePlace(d.doc)} /> : d.kind === 's' ? <SalarySlip entry={d.entry} slip={d.slip} account={d.account} s={s} /> : <QuotationDocument q={d.doc} s={s} />}
    </main>
  );
}
