import QRCode from 'qrcode';
import type { ReactNode } from 'react';
import {
  amountInWords, billTotals, discountLines, discountName, feeDues, fmtDate, inr, INVOICE_STATUSES, invoiceTotals, lateFine, lateFines, lateSum, QUOTE_STATUSES, quoteStatus, statusMeta, taxLines, todayISO,
  type CrmSettings, type Invoice, type InvoicePayment, type Refund, type Quotation,
} from '@/lib/crm';

/**
 * The printed quotation, invoice and payment receipt. One A4 layout, used by
 * the admin print pages and by the private link customers open.
 */
export const INK = '#07133B', BLUE = '#0056D2';
export const caption = 'text-[10px] font-bold uppercase tracking-[0.08em] text-[#5B6785]';
export const money = (n: number) => inr(n).replace('₹', '₹ ');

/** Always two decimals inside tables, so columns line up. */
export const cell = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function Sheet({ s, title, meta, status, children, footer }: {
  s: CrmSettings; title: string; meta: [string, string][]; status?: { label: string; color: string; bg: string }; children: ReactNode; footer: string;
}) {
  return (
    <article className="crm-sheet mx-auto w-full max-w-[210mm] bg-white text-[12.5px] leading-[1.5] text-[#1F2A44] border border-gray-200 print:border-0">
      <div className="h-2" style={{ background: `linear-gradient(90deg, ${INK}, ${BLUE})` }} />
      <div className="p-5 sm:p-10">
        <header className="flex flex-col sm:flex-row print:flex-row justify-between gap-5 sm:gap-8">
          <div className="max-w-[340px]">
            <img src="/logo.png" alt={s.name} className="h-12 object-contain mb-3" />
            <div className="font-bold text-[15px]" style={{ color: INK }}>{s.name}</div>
            <div className="whitespace-pre-line">{s.address}</div>
            <div>{[s.phone && `Phone: ${s.phone}`, s.email, s.website].filter(Boolean).join('  |  ')}</div>
            {(s.gstin || s.pan) && <div className="font-semibold">{[s.gstin && `GSTIN: ${s.gstin}`, s.pan && `PAN: ${s.pan}`].filter(Boolean).join('  |  ')}</div>}
          </div>
          <div className="sm:text-right print:text-right shrink-0">
            <h1 className="text-[26px] font-bold leading-tight" style={{ color: BLUE }}>{title}</h1>
            <table className="mt-2 sm:ml-auto print:ml-auto">
              <tbody>
                {meta.map(([k, v]) => (
                  <tr key={k}><td className="pr-4 text-left text-[#5B6785]">{k}</td><td className="text-right font-semibold" style={{ color: INK }}>{v}</td></tr>
                ))}
              </tbody>
            </table>
            {status && <span className="mt-2 inline-block rounded px-2.5 py-1 text-[11px] font-bold" style={{ color: status.color, background: status.bg }}>{status.label}</span>}
          </div>
        </header>
        {children}
        <footer className="mt-8 border-t border-gray-200 pt-3 text-center text-[11px] text-[#5B6785]">{footer}</footer>
      </div>
    </article>
  );
}

function BillTo({ d, label }: { d: Invoice | Quotation; label: string }) {
  return (
    <div>
      <div className={caption}>{label}</div>
      <div className="mt-1 text-[14px] font-bold" style={{ color: INK }}>{d.bill_name}</div>
      {d.bill_guardian && <div>Parent / guardian: {d.bill_guardian}</div>}
      {d.bill_address && <div className="whitespace-pre-line">{d.bill_address}</div>}
      {d.bill_state && <div>State: {d.bill_state}</div>}
      <div>{[d.bill_phone, d.bill_email].filter(Boolean).join('  |  ')}</div>
      {d.bill_gstin && <div className="font-semibold">GSTIN: {d.bill_gstin}</div>}
    </div>
  );
}

function Items({ d, s }: { d: Invoice | Quotation; s: CrmSettings }) {
  const t = billTotals(d);
  // SAC codes only matter on a GST bill.
  const showSac = t.tax > 0 && d.items.some((it) => it.sac || s.sac);
  const th = 'px-3 py-2 font-semibold';
  return (
    <div className="mt-6 overflow-x-auto print:overflow-visible">
      <table className="w-full min-w-[460px] print:min-w-0">
        <thead>
          <tr className="text-left text-white" style={{ background: INK }}>
            <th className={`${th} w-9`}>#</th><th className={th}>Description</th>
            {showSac && <th className={`${th} w-20`}>SAC</th>}
            <th className={`${th} w-14 text-right`}>Qty</th><th className={`${th} w-28 text-right`}>Rate (₹)</th><th className={`${th} w-32 text-right`}>Amount (₹)</th>
          </tr>
        </thead>
        <tbody>
          {d.items.map((it, i) => (
            <tr key={i} className="border-b border-gray-200 align-top" style={{ breakInside: 'avoid' }}>
              <td className="px-3 py-2.5 text-[#5B6785]">{i + 1}</td>
              <td className="px-3 py-2.5 font-medium whitespace-pre-line" style={{ color: INK }}>{it.description}</td>
              {showSac && <td className="px-3 py-2.5">{it.sac || s.sac}</td>}
              <td className="px-3 py-2.5 text-right tabular-nums">{it.qty}</td>
              <td className="px-3 py-2.5 text-right tabular-nums">{cell(it.rate)}</td>
              <td className="px-3 py-2.5 text-right tabular-nums font-medium">{cell(it.qty * it.rate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const Row = ({ k, v, strong, color }: { k: string; v: string; strong?: boolean; color?: string }) => (
  <div className={`flex justify-between gap-6 ${strong ? 'font-bold' : ''}`} style={{ color }}><dt>{k}</dt><dd className="tabular-nums">{v}</dd></div>
);

function Totals({ d, s, children }: { d: Invoice | Quotation; s: CrmSettings; children?: ReactNode }) {
  const t = billTotals(d);
  return (
    <div className="mt-4 flex flex-col-reverse sm:flex-row print:flex-row justify-between gap-6" style={{ breakInside: 'avoid' }}>
      <div className="max-w-[330px]">
        <div className={caption}>Amount in words</div>
        <div className="mt-1 font-semibold" style={{ color: INK }}>{amountInWords(t.total)}</div>
      </div>
      <dl className="w-full sm:w-[270px] print:w-[270px] shrink-0 space-y-1">
        <Row k="Subtotal" v={money(t.subtotal)} />
        {discountLines(d).filter((l) => l.amount > 0).map((l) => <Row key={l.label} k={discountName(l)} v={`− ${money(l.amount)}`} color="#0F7A4E" />)}
        {t.tax > 0 && t.discount > 0 && <Row k="Taxable value" v={money(t.taxable)} />}
        {taxLines(t.tax, d.tax_percent, d.bill_state, s.state).map((l) => <Row key={l.label} k={l.label} v={money(l.amount)} />)}
        <div className="!mt-2 rounded px-3 py-2 text-[15px] text-white" style={{ background: BLUE }}><Row k="Total" v={money(t.total)} strong /></div>
        {children}
      </dl>
    </div>
  );
}

function Terms({ notes, terms, s }: { notes: string; terms: string; s: CrmSettings }) {
  return (
    <section className="mt-8 flex justify-between items-end gap-8" style={{ breakInside: 'avoid' }}>
      <div className="flex-1 space-y-3 text-[11.5px]">
        {notes && <div><div className={caption}>Notes</div><div className="whitespace-pre-line">{notes}</div></div>}
        {terms && <div><div className={caption}>Terms &amp; conditions</div><div className="whitespace-pre-line">{terms}</div></div>}
      </div>
      <Signature s={s} />
    </section>
  );
}

export const Signature = ({ s }: { s: CrmSettings }) => (
  <div className="w-[170px] shrink-0 text-center">
    <div className="text-[11px]">For {s.name}</div>
    <div className="mt-12 border-t border-gray-400 pt-1 text-[11px] font-semibold">{s.signatory || 'Authorised signatory'}</div>
  </div>
);

/** Bank and UPI details, with a scan-to-pay code for exactly the amount due. */
async function PayBox({ s, amount, reference }: { s: CrmSettings; amount: number; reference: string }) {
  if (amount <= 0 || (!s.account_number && !s.upi_id)) return null;
  const upi = s.upi_id ? `upi://pay?${new URLSearchParams({ pa: s.upi_id, pn: s.account_name || s.name, am: amount.toFixed(2), cu: 'INR', tn: reference }).toString().replace(/\+/g, '%20')}` : '';
  const qr = upi ? await QRCode.toDataURL(upi, { margin: 1, width: 240 }) : '';
  const bank: [string, string][] = [['Account name', s.account_name], ['Bank', s.bank_name], ['Account no.', s.account_number], ['IFSC', s.ifsc]];
  return (
    <section className="mt-6 flex justify-between gap-6 rounded border border-[#CFDCF7] bg-[#F5F8FF] p-4" style={{ breakInside: 'avoid' }}>
      <div>
        <div className={caption}>How to pay</div>
        {s.account_number && (
          <table className="mt-1"><tbody>{bank.filter(([, v]) => v).map(([k, v]) => <tr key={k}><td className="pr-4 text-[#5B6785]">{k}</td><td className="font-semibold" style={{ color: INK }}>{v}</td></tr>)}</tbody></table>
        )}
        {s.upi_id && <div className="mt-1"><span className="text-[#5B6785]">UPI</span> <b style={{ color: INK }}>{s.upi_id}</b> <a href={upi} className="ml-2 font-semibold underline print:hidden sm:hidden" style={{ color: BLUE }}>Pay {inr(amount)}</a></div>}
      </div>
      {qr && <div className="text-center shrink-0"><img src={qr} alt={`UPI code to pay ${inr(amount)}`} className="h-24 w-24" /><div className="text-[10px] font-semibold">Scan to pay {inr(amount)}</div></div>}
    </section>
  );
}

export function InvoiceDocument({ inv, s, place = [] }: { inv: Invoice; s: CrmSettings; /** Course, batch and shift, with their headings. */ place?: [string, string][] }) {
  const t = invoiceTotals(inv);
  const cancelled = t.status === 'cancelled';
  const fine = lateFine(inv, s), now = Math.round((t.balance + fine) * 100) / 100;
  const dues = feeDues(inv), next = t.total > 0 ? dues[0]?.date || inv.due_date : '';
  const plan = cancelled ? [] : [...(inv.installments ?? [])].sort((a, b) => a.date.localeCompare(b.date));
  return (
    <Sheet s={s} title={t.tax > 0 && s.gstin ? 'Tax Invoice' : 'Invoice'} status={statusMeta(INVOICE_STATUSES, t.status)}
      meta={[['Invoice no.', inv.number], ['Date', fmtDate(inv.date)], ...(next ? [['Due date', fmtDate(next)] as [string, string]] : [])]}
      footer={`Thank you for choosing ${s.name}. This is a computer-generated invoice.`}>
      <section className="mt-6 flex flex-col sm:flex-row print:flex-row justify-between gap-6">
        <div><BillTo d={inv} label="Billed to" />{place.length > 0 && <div className="mt-2">{place.map(([k, v]) => <div key={k}>{k}: <b style={{ color: INK }}>{v}</b></div>)}</div>}</div>
        {!cancelled && (
          <div className="sm:text-right print:text-right shrink-0">
            <div className={caption}>Balance due</div>
            <div className="text-[24px] font-bold leading-tight" style={{ color: t.balance > 0 ? '#B42318' : '#0F7A4E' }}>{money(now)}</div>
            {fine > 0 && <div>with {money(fine)} late fine till {fmtDate(todayISO())}</div>}
          </div>
        )}
      </section>
      <Items d={inv} s={s} />
      <Totals d={inv} s={s}>
        {!cancelled && <div className="!mt-2 space-y-1 px-3"><Row k="Paid" v={money(t.paid)} color="#0F7A4E" /><Row k="Balance due" v={money(t.balance)} strong color={t.balance > 0 ? '#B42318' : '#0F7A4E'} />{fine > 0 && <><Row k="Late fine till today" v={money(fine)} color="#B42318" /><Row k="To pay with fine" v={money(now)} strong color="#B42318" /></>}</div>}
      </Totals>
      {plan.length > 0 && (
        <section className="mt-6" style={{ breakInside: 'avoid' }}>
          <div className={caption}>Instalments</div>
          <table className="mt-1 w-full"><tbody>
            {plan.map((p, i) => {
              // Dues are the unpaid tail of the plan, so count them from the end.
              const due = dues[i - (plan.length - dues.length)]?.amount ?? 0;
              return <tr key={i} className="border-b border-gray-200"><td className="py-1.5 pr-3 w-8 text-[#5B6785]">{i + 1}</td><td className="py-1.5 pr-3">{fmtDate(p.date)}</td><td className="py-1.5 pr-3 font-semibold" style={{ color: due ? undefined : '#0F7A4E' }}>{due === 0 ? 'Paid' : due < p.amount ? `${money(due)} left` : 'To pay'}</td><td className="py-1.5 text-right font-semibold tabular-nums">{money(p.amount)}</td></tr>;
            })}
          </tbody></table>
        </section>
      )}
      {fine > 0 && <p className="mt-3">Late fine: {lateFines(inv, s).map((f) => `${money(f.fine)} for ${f.days} ${f.days === 1 ? 'day' : 'days'} on the fee due ${fmtDate(f.date)}${f.less > 0 ? ` (after ${money(f.less)} already paid or waived)` : ''}`).join('; ')}. It grows by {money(s.fine_per_day)} a day{s.fine_max > 0 ? `, up to ${money(s.fine_max)} for one instalment` : ''}, until the fee is paid.</p>}
      {inv.payments.length > 0 && (
        <section className="mt-6" style={{ breakInside: 'avoid' }}>
          <div className={caption}>Payments received</div>
          <table className="mt-1 w-full">
            <tbody>
              {inv.payments.map((p, i) => (
                <tr key={p.receipt ?? i} className="border-b border-gray-200">
                  <td className="py-1.5 pr-3">{fmtDate(p.date)}</td><td className="py-1.5 pr-3">{p.receipt}</td>
                  <td className="py-1.5 pr-3">{[p.mode, p.reference, lateSum(p.late) > 0 && `with ${money(lateSum(p.late))} late fine`].filter(Boolean).join(' · ')}</td><td className="py-1.5 text-right font-semibold tabular-nums">{money(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {!!inv.refunds?.length && (
        <section className="mt-6" style={{ breakInside: 'avoid' }}>
          <div className={caption}>Refunds given</div>
          <table className="mt-1 w-full"><tbody>{inv.refunds.map((r) => (
            <tr key={r.voucher} className="border-b border-gray-200"><td className="py-1.5 pr-3">{fmtDate(r.date)}</td><td className="py-1.5 pr-3">{r.voucher}</td><td className="py-1.5 pr-3">{[r.mode, r.reference].filter(Boolean).join(' · ')}</td><td className="py-1.5 text-right font-semibold tabular-nums">− {money(r.amount)}</td></tr>))}</tbody></table>
        </section>
      )}
      {!cancelled && <PayBox s={s} amount={now} reference={inv.number} />}
      <Terms notes={inv.notes} terms={inv.terms} s={s} />
    </Sheet>
  );
}

export function QuotationDocument({ q, s }: { q: Quotation; s: CrmSettings }) {
  const status = quoteStatus(q);
  return (
    <Sheet s={s} title="Quotation" status={['draft', 'sent'].includes(status) ? undefined : statusMeta(QUOTE_STATUSES, status)}
      meta={[['Quotation no.', q.number], ['Date', fmtDate(q.date)], ...(q.valid_until ? [['Valid until', fmtDate(q.valid_until)] as [string, string]] : [])]}
      footer={`This is a quotation, not a bill. For questions call ${s.phone}.`}>
      <section className="mt-6"><BillTo d={q} label="Prepared for" /></section>
      {q.subject && <p className="mt-4 font-semibold" style={{ color: INK }}>Subject: {q.subject}</p>}
      <Items d={q} s={s} />
      <Totals d={q} s={s} />
      <Terms notes={q.notes} terms={q.terms} s={s} />
    </Sheet>
  );
}

export function ReceiptDocument({ inv, p, s }: { inv: Invoice; p: InvoicePayment; s: CrmSettings }) {
  // What was still due right after this payment, not today's balance.
  const upTo = inv.payments.slice(0, inv.payments.indexOf(p) + 1).reduce((n, x) => n + x.amount - lateSum(x.late), 0), fine = lateSum(p.late);
  const total = billTotals(inv).total;
  const lines: [string, string][] = [
    ['Received from', [inv.bill_name, inv.bill_guardian && `(parent / guardian: ${inv.bill_guardian})`].filter(Boolean).join(' ')],
    ['Amount in words', amountInWords(p.amount)],
    ['Payment mode', [p.mode, p.reference].filter(Boolean).join(' · ')],
    ['Towards', inv.items.map((i) => i.description).join(', ')],
    ...(fine > 0 ? [['Made up of', `${money(p.amount - fine)} fee and ${money(fine)} late fine`] as [string, string]] : []),
    ['Against invoice', `${inv.number} dated ${fmtDate(inv.date)}`],
  ];
  return (
    <Sheet s={s} title="Payment Receipt" meta={[['Receipt no.', p.receipt ?? '—'], ['Date', fmtDate(p.date)]]} footer="This is a computer-generated receipt. Cheque payments are subject to realisation.">
      <div className="mt-6 flex items-center justify-between rounded px-5 py-4 text-white" style={{ background: BLUE }}><span className="font-semibold">Amount received</span><span className="text-[24px] font-bold">{money(p.amount)}</span></div>
      <table className="mt-5 w-full"><tbody>{lines.map(([k, v]) => <tr key={k} className="border-b border-gray-200 align-top"><td className="w-40 py-2.5 pr-4 text-[#5B6785]">{k}</td><td className="py-2.5 font-semibold" style={{ color: INK }}>{v}</td></tr>)}</tbody></table>
      <div className="mt-5 flex justify-between items-end gap-8">
        <dl className="w-[260px] space-y-1"><Row k="Invoice total" v={money(total)} /><Row k={fine > 0 ? 'Fee paid so far' : 'Paid so far'} v={money(upTo)} color="#0F7A4E" /><Row k="Balance" v={money(Math.max(total - upTo, 0))} strong /></dl>
        <Signature s={s} />
      </div>
    </Sheet>
  );
}

export function RefundDocument({ inv, r, s }: { inv: Invoice; r: Refund; s: CrmSettings }) {
  const upTo = (inv.refunds ?? []).slice(0, (inv.refunds ?? []).indexOf(r) + 1).reduce((n, x) => n + x.amount, 0), received = inv.payments.reduce((n, p) => n + p.amount, 0);
  const lines: [string, string][] = [
    ['Refunded to', [inv.bill_name, inv.bill_guardian && `(parent / guardian: ${inv.bill_guardian})`].filter(Boolean).join(' ')],
    ['Amount in words', amountInWords(r.amount)],
    ['Given by', [r.mode, r.reference].filter(Boolean).join(' · ')],
    ...(r.reason ? [['Reason', r.reason] as [string, string]] : []),
    ['Against invoice', `${inv.number} dated ${fmtDate(inv.date)}`],
  ];
  return (
    <Sheet s={s} title="Refund Voucher" meta={[['Voucher no.', r.voucher], ['Date', fmtDate(r.date)]]} footer="This is a computer-generated refund voucher.">
      <div className="mt-6 flex items-center justify-between rounded px-5 py-4 text-white" style={{ background: BLUE }}><span className="font-semibold">Amount refunded</span><span className="text-[24px] font-bold">{money(r.amount)}</span></div>
      <table className="mt-5 w-full"><tbody>{lines.map(([k, v]) => <tr key={k} className="border-b border-gray-200 align-top"><td className="w-40 py-2.5 pr-4 text-[#5B6785]">{k}</td><td className="py-2.5 font-semibold" style={{ color: INK }}>{v}</td></tr>)}</tbody></table>
      <div className="mt-5 flex justify-between items-end gap-8">
        <dl className="w-[260px] space-y-1"><Row k="Fee received" v={money(received)} /><Row k="Refunded so far" v={money(upTo)} color="#B42318" /><Row k="Kept" v={money(Math.max(received - upTo, 0))} strong /></dl>
        <Signature s={s} />
      </div>
      <p className="mt-10 text-right text-[#5B6785]">Received by: ______________________</p>
    </Sheet>
  );
}
