export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { getRow, normalizeInvoice } from '@/lib/crmStore';
import { fmtDate, inr, INSTITUTE, invoiceTotals, INVOICE_STATUSES, statusMeta, type Invoice } from '@/lib/crm';
import PrintButton from './PrintButton';

export default async function PrintInvoice({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthenticated())) redirect('/admin/login');
  const { id } = await params;
  const raw = await getRow<Invoice>('invoices', Number(id)).catch(() => null);
  if (!raw) notFound();
  const inv = normalizeInvoice(raw);
  const t = invoiceTotals(inv);
  const st = statusMeta(INVOICE_STATUSES, t.status);

  return (
    <div className="max-w-3xl mx-auto">
      <div className="print:hidden flex items-center justify-between mb-4">
        <Link href={`/admin/crm/invoices/${inv.id}`} className="text-sm font-semibold text-gray-500 hover:text-[#0056D2]">← Back to invoice</Link>
        <PrintButton />
      </div>

      <article className="bg-white rounded-xl print:rounded-none border border-gray-200 print:border-0 p-8 text-[13px] text-gray-800">
        <header className="flex items-start justify-between gap-6 pb-5 border-b-2 border-[#0056D2]">
          <div>
            <img src="/logo.png" alt="CLATians" className="h-12 object-contain mb-2" />
            <div className="font-bold text-base text-[#07133B]">{INSTITUTE.name}</div>
            <div className="text-gray-600 max-w-xs">{INSTITUTE.address}</div>
            <div className="text-gray-600">Phone: {INSTITUTE.phone}{INSTITUTE.email ? ` · ${INSTITUTE.email}` : ''}</div>
            {INSTITUTE.gstin && <div className="text-gray-600">GSTIN: {INSTITUTE.gstin}</div>}
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-[#0056D2] tracking-wide">{t.tax > 0 ? 'TAX INVOICE' : 'INVOICE'}</div>
            <div className="mt-2"><span className="text-gray-500">No.</span> <b>{inv.number}</b></div>
            <div><span className="text-gray-500">Date</span> {fmtDate(inv.date)}</div>
            {inv.due_date && <div><span className="text-gray-500">Due</span> {fmtDate(inv.due_date)}</div>}
            <div className="mt-2 inline-block text-xs font-bold px-2.5 py-1 rounded-full" style={{ color: st.color, background: st.bg }}>{st.label.toUpperCase()}</div>
          </div>
        </header>

        <section className="py-5">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Billed to</div>
          <div className="font-bold text-base text-gray-900">{inv.bill_name}</div>
          {inv.bill_phone && <div>{inv.bill_phone}</div>}
          {inv.bill_email && <div>{inv.bill_email}</div>}
          {inv.bill_address && <div className="text-gray-600">{inv.bill_address}</div>}
        </section>

        <table className="w-full">
          <thead>
            <tr className="bg-[#E7EEFF] text-[#07133B] text-left">
              <th className="px-3 py-2 font-semibold w-10">#</th>
              <th className="px-3 py-2 font-semibold">Description</th>
              <th className="px-3 py-2 font-semibold text-right w-16">Qty</th>
              <th className="px-3 py-2 font-semibold text-right w-28">Rate</th>
              <th className="px-3 py-2 font-semibold text-right w-32">Amount</th>
            </tr>
          </thead>
          <tbody>
            {inv.items.map((it, i) => (
              <tr key={i} className="border-b border-gray-100">
                <td className="px-3 py-2 text-gray-500">{i + 1}</td>
                <td className="px-3 py-2">{it.description}</td>
                <td className="px-3 py-2 text-right">{it.qty}</td>
                <td className="px-3 py-2 text-right">{inr(it.rate)}</td>
                <td className="px-3 py-2 text-right font-medium">{inr(it.qty * it.rate)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end mt-4">
          <dl className="w-72 space-y-1">
            <div className="flex justify-between"><dt className="text-gray-500">Subtotal</dt><dd>{inr(t.subtotal)}</dd></div>
            {t.discount > 0 && <div className="flex justify-between"><dt className="text-gray-500">Discount / scholarship</dt><dd>− {inr(t.discount)}</dd></div>}
            {t.tax > 0 && <div className="flex justify-between"><dt className="text-gray-500">GST @ {inv.tax_percent}%</dt><dd>{inr(t.tax)}</dd></div>}
            <div className="flex justify-between pt-2 border-t border-gray-200 text-base font-bold text-[#07133B]"><dt>Total</dt><dd>{inr(t.total)}</dd></div>
            <div className="flex justify-between text-[#0F7A4E]"><dt>Amount paid</dt><dd>{inr(t.paid)}</dd></div>
            <div className="flex justify-between font-bold" style={{ color: t.balance > 0 ? '#B42318' : '#0F7A4E' }}><dt>Balance due</dt><dd>{inr(Math.max(t.balance, 0))}</dd></div>
          </dl>
        </div>

        {inv.payments.length > 0 && (
          <section className="mt-6">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Payment history</div>
            <table className="w-full">
              <tbody>
                {inv.payments.map((p, i) => (
                  <tr key={i} className="border-b border-gray-100">
                    <td className="py-1.5 pr-3 w-32">{fmtDate(p.date)}</td>
                    <td className="py-1.5 pr-3">{p.mode}{p.reference ? ` · ${p.reference}` : ''}</td>
                    <td className="py-1.5 text-right font-medium">{inr(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {inv.notes && <section className="mt-6 text-gray-600 whitespace-pre-line"><div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Notes</div>{inv.notes}</section>}

        <footer className="mt-10 pt-4 border-t border-gray-200 flex justify-between items-end text-xs text-gray-500">
          <span>Thank you for choosing CLATians. This is a computer-generated invoice.</span>
          <span className="text-right"><span className="block h-10" />Authorised signatory</span>
        </footer>
      </article>
    </div>
  );
}
