'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { adminApi } from '@/lib/adminApi';
import { fmtDate, inr, invoiceTotals, INVOICE_STATUSES, feeDues, isOverdue, lateFine, lateSum, overdueAmount, refundedOf, statusMeta, todayISO, type FineRule, type Invoice } from '@/lib/crm';
import { Badge, btnGhost, btnPrimary, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';
import Instalments from './Instalments';
import LateFine from './LateFine';
import Refunds from '@/components/crm/Refunds';
import ListSelect from '@/components/crm/ListSelect';
import BillFields, { NumInput, ShareButtons, Summary } from '@/components/crm/BillFields';

export type InvoiceDraft = Omit<Invoice, 'id' | 'created_at' | 'number' | 'total' | 'paid'> & { id?: number; number?: string };
const card = 'bg-white rounded-2xl border border-[#E5E9F2] p-5';

export default function InvoiceEditor({ initial, homeState, instituteName, fineRule, sharePath, admin, place }: { fineRule: FineRule; admin?: boolean; /** Course, batch and shift of the student. */ place?: string; initial: InvoiceDraft; homeState: string; instituteName: string; sharePath?: string }) {
  const router = useRouter();
  const [inv, setInv] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pay, setPay] = useState({ date: todayISO(), amount: 0, fine: 0, mode: 'Cash', reference: '' });
  const url = `/api/admin/crm/invoices/${inv.id}`;
  const t = invoiceTotals(inv);
  const cancelled = inv.status === 'cancelled';
  // The fine on the day the money came in, which may be before today.
  const fine = lateFine(inv, fineRule), fineThen = lateFine(inv, fineRule, pay.date || undefined), late = overdueAmount(inv);
  const fill = (amount: number) => setPay({ ...pay, amount, fine: fineThen });

  const set = (patch: Partial<InvoiceDraft>) => { setInv((p) => ({ ...p, ...patch })); setDirty(true); setMsg(null); };

  async function run(fn: () => Promise<string | void>) {
    setBusy(true); setMsg(null);
    try { const text = await fn(); if (text) setMsg({ ok: true, text }); router.refresh(); }
    catch (e) { setMsg({ ok: false, text: (e as Error).message }); } finally { setBusy(false); }
  }
  const save = (extra: Partial<InvoiceDraft> = {}, done = 'Saved') => run(async () => {
    const { invoice } = await adminApi<{ invoice: Invoice }>(inv.id ? url : '/api/admin/crm/invoices', inv.id ? 'PATCH' : 'POST', { ...inv, ...extra });
    setDirty(false);
    if (!inv.id) { router.replace(`/admin/crm/invoices/${invoice.id}`); return; }
    setInv(invoice);
    return done;
  });
  const addPayment = () => run(async () => {
    const { invoice, receipt } = await adminApi<{ invoice: Invoice; receipt: string }>(`${url}/payments`, 'POST', pay);
    setInv((p) => ({ ...p, payments: invoice.payments, status: invoice.status }));
    setPay({ date: todayISO(), amount: 0, fine: 0, mode: pay.mode, reference: '' });
    return `Payment recorded. Receipt ${receipt} is ready.`;
  });
  const removePayment = (receipt: string | undefined, index: number, amount: number) => {
    if (!confirm(`Delete the payment of ${inr(amount)} for good? It also leaves Accounts, and the fee becomes due again${fineRule.fine_per_day > 0 ? ', with its late fine' : ''}. This cannot be undone.`)) return;
    run(async () => {
      const { invoice } = await adminApi<{ invoice: Invoice }>(`${url}/payments?${receipt ? `receipt=${encodeURIComponent(receipt)}` : `index=${index}`}`, 'DELETE');
      setInv((p) => ({ ...p, payments: invoice.payments, status: invoice.status }));
      return 'Payment deleted';
    });
  };
  const remove = () => {
    const with_ = inv.payments.length ? ` and its ${inv.payments.length === 1 ? 'payment' : `${inv.payments.length} payments`} of ${inr(inv.payments.reduce((s, p) => s + p.amount, 0))}? The money also leaves Accounts, and the receipts stop working.` : '?';
    if (!confirm(`Delete invoice ${inv.number}${with_} This cannot be undone.`)) return;
    run(async () => { await adminApi(inv.payments.length ? `${url}?payments=delete` : url, 'DELETE'); router.push('/admin/crm/invoices'); });
  };

  return (
    <div className="max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
        <div>
          <Link href="/admin/crm/invoices" className="text-xs font-semibold text-gray-500 hover:text-[#0056D2]">← Invoices</Link>
          <h1 style={{ color: '#1043E9' }} className="text-2xl font-bold mt-1 flex items-center gap-3">{inv.id ? inv.number : 'New invoice'}{inv.id && <Badge {...statusMeta(INVOICE_STATUSES, t.status)} />}</h1>
          {place && <p className="text-sm text-gray-600 mt-1">{place}</p>}
          {inv.id && isOverdue(inv) && <p className="text-sm font-semibold text-[#B42318] mt-1">Overdue since {fmtDate(feeDues(inv)[0].date)}{fine > 0 && ` · late fine till today ${inr(fine)}`}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {inv.id && <Link href={`/admin/crm/invoices/${inv.id}/print`} target="_blank" className={btnSecondary}>View / Print</Link>}
          <button onClick={() => save()} disabled={busy || cancelled} className={btnPrimary}>{busy ? 'Saving…' : inv.id ? 'Save changes' : 'Create invoice'}</button>
        </div>
      </div>
      {msg && <div role="status" className={`mb-4 rounded-xl px-4 py-2.5 text-sm border ${msg.ok ? 'bg-green-50 text-[#0F7A4E] border-green-100' : 'bg-red-50 text-red-700 border-red-100'}`}>{msg.text}</div>}

      <div className="grid xl:grid-cols-[1fr_320px] gap-5 items-start">
        <div className="space-y-5 min-w-0">
          {inv.id && (
            <section className={card}>
              <h2 className="font-bold text-[#07133B] mb-3">Payments</h2>
              {inv.payments.length === 0 && <p className="text-sm text-gray-500 mb-3">{t.total === 0 ? 'Nothing to pay: the fee is fully covered, so this invoice counts as paid.' : 'No payment yet.'}</p>}
              <ul className="divide-y divide-gray-100 mb-3">
                {inv.payments.map((p, i) => (
                  <li key={p.receipt ?? i} className="py-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                    <b className="text-[#0F7A4E]">{inr(p.amount)}</b><span className="text-gray-600">{fmtDate(p.date)} · {[lateSum(p.late) > 0 && `with ${inr(lateSum(p.late))} late fine`, p.mode, p.reference, p.by && `by ${p.by}`].filter(Boolean).join(' · ')}</span>
                    <span className="ml-auto flex gap-1">
                      {p.receipt && <Link target="_blank" href={`/admin/crm/invoices/${inv.id}/print?receipt=${encodeURIComponent(p.receipt)}`} className={btnGhost}>Receipt {p.receipt.split('-').at(-1)}</Link>}
                      {!cancelled && <button type="button" disabled={busy} onClick={() => removePayment(p.receipt, i, p.amount)} className={`${btnGhost} !text-red-600 hover:!bg-red-50`}>Delete</button>}
                    </span>
                  </li>
                ))}
              </ul>
              {!cancelled && t.balance > 0 && (dirty
                ? <p className="text-sm text-[#A1450F]">Save your changes before recording a payment.</p>
                : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end rounded-xl bg-[#F7F9FB] p-3">
                    <label className="block"><span className={labelCls}>{fineThen > 0 ? 'Fee (₹)' : 'Amount (₹)'}</span><NumInput label="Payment amount" value={pay.amount} onChange={(amount) => setPay({ ...pay, amount })} /></label>
                    {fineThen > 0 && <label className="block"><span className={labelCls}>Late fine (₹)</span><NumInput label="Late fine" value={pay.fine} onChange={(f) => setPay({ ...pay, fine: f })} /></label>}
                    <label className="block"><span className={labelCls}>Date</span><input type="date" max={todayISO()} className={inputCls} value={pay.date} onChange={(e) => setPay({ ...pay, date: e.target.value, fine: pay.fine && lateFine(inv, fineRule, e.target.value || undefined) })} /></label>
                    <ListSelect list="payment_modes" label="Mode" blank="Choose" value={pay.mode} onChange={(mode) => setPay({ ...pay, mode })} />
                    <label className="block"><span className={labelCls}>UTR / cheque no.</span><input className={inputCls} value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} /></label>
                    <button type="button" onClick={addPayment} disabled={busy || !(pay.amount + pay.fine > 0) || !pay.mode} className={`${btnPrimary} col-span-2`}>Record payment{pay.fine > 0 ? ` of ${inr(pay.amount + pay.fine)}` : ''}</button>
                    <div className="col-span-2 flex flex-col items-start gap-1 text-xs font-semibold text-[#0056D2]">
                      {late > 0 && late < t.balance && <button type="button" onClick={() => fill(late)}>Use overdue part: {inr(late)}{fineThen > 0 && ` + ${inr(fineThen)} late fine`}</button>}
                      <button type="button" onClick={() => fill(t.balance)}>Use full balance: {inr(t.balance)}{fineThen > 0 && ` + ${inr(fineThen)} late fine`}</button>
                    </div>
                    {fineThen > pay.fine && pay.amount > 0 && <p className="col-span-full text-xs text-[#A1450F]">{inr(Math.round((fineThen - pay.fine) * 100) / 100)} of late fine is not in this payment. A fine is dropped once its fee is fully paid.</p>}
                  </div>
                ))}
            </section>
          )}
          {inv.id && !cancelled && <LateFine inv={{ ...inv, id: inv.id } as Invoice} rule={fineRule} dirty={dirty} onSaved={(i) => { setInv((p) => ({ ...p, waivers: i.waivers })); setPay((p) => ({ ...p, fine: 0 })); router.refresh(); }} />}
          {inv.id && (inv.payments.length > 0 || !!inv.refunds?.length) && <section className="bg-white rounded-2xl border border-[#E5E9F2]"><h2 className="px-5 pt-5 font-bold text-[#07133B]">Refunds</h2>
            <Refunds bills={[{ ...inv, id: inv.id, number: inv.number ?? '' }]} admin={!!admin} onSaved={(i) => setInv((p) => ({ ...p, refunds: i.refunds, status: i.status }))} /></section>}
          <BillFields d={inv} set={set} disabled={cancelled} />
          {!cancelled && <Instalments total={t.total} dues={feeDues(inv)} plan={inv.installments ?? []} onChange={(installments) => set({ installments })} />}
        </div>

        <aside className="xl:sticky xl:top-4 space-y-4">
          <div className={card}>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <label className="block"><span className={labelCls}>Invoice date</span><input type="date" disabled={cancelled} className={inputCls} value={inv.date} onChange={(e) => set({ date: e.target.value })} /></label>
              <label className="block"><span className={labelCls}>{inv.installments?.length ? 'Last instalment' : 'Due date'}</span><input type="date" disabled={cancelled || !!inv.installments?.length} className={inputCls} value={inv.installments?.length ? inv.installments.reduce((m, p) => (p.date > m ? p.date : m), '') : inv.due_date} onChange={(e) => set({ due_date: e.target.value })} /></label>
            </div>
            <Summary d={inv} homeState={homeState}>
              <div className="flex justify-between text-[#0F7A4E]"><dt>Paid</dt><dd>{inr(t.paid)}</dd></div>
              {refundedOf(inv) > 0 && <div className="flex justify-between text-[#B42318]"><dt>Refunded</dt><dd>− {inr(refundedOf(inv))}</dd></div>}
              <div className="flex justify-between font-bold" style={{ color: t.balance > 0 ? '#B42318' : '#0F7A4E' }}><dt>Balance due</dt><dd>{inr(t.balance)}</dd></div>
              {fine > 0 && <><div className="flex justify-between text-[#B42318]"><dt>Late fine till today</dt><dd>{inr(fine)}</dd></div><div className="flex justify-between font-bold text-[#B42318]"><dt>Balance with fine</dt><dd>{inr(t.balance + fine)}</dd></div></>}
            </Summary>
          </div>
          {sharePath && inv.id && !cancelled && (
            <div className={card}>
              <h2 className="font-bold text-[#07133B] mb-2 text-sm">Send to customer</h2>
              {dirty ? <p className="text-sm text-[#A1450F]">Save your changes first.</p> : (
                <ShareButtons path={sharePath} phone={inv.bill_phone} email={inv.bill_email} subject={`Invoice ${inv.number} from ${instituteName}`}
                  message={`Dear ${inv.bill_name}, here is your invoice ${inv.number} from ${instituteName} for ${inr(t.total)}.${t.total === 0 ? ` The full fee${t.discount > 0 ? ` of ${inr(t.subtotal)} is covered by your scholarship / discount` : ' is covered'}, so there is nothing to pay.` : t.balance > 0 ? ` Balance due: ${inr(t.balance)}${inv.installments?.length ? `, next instalment ${inr(feeDues(inv)[0].amount)} on ${fmtDate(feeDues(inv)[0].date)}` : inv.due_date ? ` by ${fmtDate(inv.due_date)}` : ''}.${fine > 0 ? ` A late fine of ${inr(fine)} has been added till today and grows every day.` : ''}` : ' It is fully paid. Thank you!'}`} />
              )}
            </div>
          )}
          {inv.id && (
            <div className={`${card} space-y-2 text-sm`}>
              {inv.student_id && <Link className="block font-semibold text-[#0056D2]" href={`/admin/crm/students/${inv.student_id}`}>Open the student →</Link>}
              {inv.lead_id && <Link className="block font-semibold text-[#0056D2]" href={`/admin/leads?lead=${inv.lead_id}`}>Open the lead →</Link>}
              {inv.quotation_id && <Link className="block font-semibold text-[#0056D2]" href={`/admin/crm/quotations/${inv.quotation_id}`}>Open the quotation →</Link>}
              <button onClick={() => (cancelled ? save({ status: '' }, 'Invoice restored') : confirm(`Cancel invoice ${inv.number}? It stays on record but is no longer due.`) && save({ status: 'cancelled' }, 'Invoice cancelled'))} disabled={busy} className={`${btnSecondary} w-full`}>{cancelled ? 'Restore invoice' : 'Cancel invoice'}</button>
              {(inv.payments.length === 0 || admin) && <button onClick={remove} disabled={busy} className="w-full font-semibold text-red-600 py-1 hover:underline">{inv.payments.length ? 'Delete invoice and payments' : 'Delete invoice'}</button>}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
