'use client';
import Link from 'next/link';
import { btnPrimary, inputCls, labelCls } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import { ShareButtons } from '@/components/crm/BillFields';
import DiscountFields from '@/components/crm/DiscountFields';
import ListSelect, { useList } from '@/components/crm/ListSelect';
import WhatsApp from '@/components/crm/WhatsApp';
import type { Welcome } from '@/lib/admission';
import { discountSum, inr, priced, type Discount } from '@/lib/crm';
import { sameText } from '@/lib/lists';

export type Fee = { fee: string; discounts: Discount[]; paid_now: string; pay_mode: string; pay_ref: string };
export const NO_FEE: Fee = { fee: '', discounts: [], paid_now: '', pay_mode: '', pay_ref: '' };

/** The website's fee of a batch. */
export function useBatchFee() {
  const { shown } = useList('programs');
  return (batch: string) => shown.find((o) => sameText(o.value, batch))?.rate ?? 0;
}
/** A new course fee; percent discounts follow it. */
export const withFee = (f: Fee, fee: string): Fee => ({ ...f, fee, discounts: priced(f.discounts, Number(fee) || 0) });

/** The fee part of an admission. The invoice and receipt are made from it. */
export function FeeFields({ value: f, onChange, billed, batch }: { value: Fee; onChange: (f: Fee) => void; billed?: string; batch: string }) {
  const rate = useBatchFee()(batch);
  if (billed) return <p className="mt-4 rounded-xl bg-[#F2F6FF] px-4 py-3 text-sm text-gray-800">Invoice {billed} is already made for this person, so no new one is needed.</p>;
  const fee = Number(f.fee) || 0, off = discountSum(f.discounts), net = fee - off;
  const set = (p: Partial<Fee>) => onChange({ ...f, ...p });
  return (
    <fieldset className="mt-4 rounded-xl border border-[#DCE6FF] bg-[#F7F9FF] p-4">
      <legend className="px-1 text-sm font-bold text-[#07133B]">Fee</legend>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="block"><span className={labelCls}>Course fee (₹)</span><input type="number" min={0} className={inputCls} value={f.fee} onChange={(e) => onChange(withFee(f, e.target.value))} /></label>
        {rate > fee && fee > 0 && !off && <p className="self-end pb-1 text-xs text-gray-700">The website fee is {inr(rate)}. <button type="button" className="font-semibold text-[#0056D2] hover:underline" onClick={() => onChange({ ...f, fee: String(rate), discounts: [{ label: 'Course discount', amount: rate - fee }] })}>Use it and show {inr(rate - fee)} as discount</button></p>}
        <div className="sm:col-span-2"><DiscountFields base={fee} lines={f.discounts} onChange={(discounts) => set({ discounts })} /></div>
        <p aria-live="polite" className={`sm:col-span-2 flex flex-wrap items-baseline justify-between gap-x-4 rounded-xl px-4 py-3 text-sm ${net < 0 ? 'bg-red-50 text-red-700' : 'bg-[#E7EEFF] text-[#07133B]'}`}><span>{net < 0 ? 'The discounts are more than the course fee' : off > 0 ? `Fee to pay, after ${inr(off)} off` : 'Fee to pay'}</span><b className="text-lg">{inr(Math.max(net, 0))}</b></p>
        <label className="block"><span className={labelCls}>Received now (₹)</span><input type="number" min={0} className={inputCls} value={f.paid_now} onChange={(e) => set({ paid_now: e.target.value })} /></label>
        {Number(f.paid_now) > 0 && <><ListSelect list="payment_modes" label="Paid by *" blank="Choose" value={f.pay_mode} onChange={(pay_mode) => set({ pay_mode })} />
          <label className="block"><span className={labelCls}>UTR / cheque no.</span><input className={inputCls} value={f.pay_ref} onChange={(e) => set({ pay_ref: e.target.value })} /></label></>}
      </div>
      <p className="mt-2 text-xs text-gray-600">{Number(f.fee) > 0 ? 'The invoice is made with the admission, ready to send.' : 'Without a fee no invoice is made. You can make it later.'}</p>
    </fieldset>
  );
}

/** Shown right after an admission: the welcome message and invoice, one tap from the family. */
export function AdmissionDone({ w, onClose }: { w: Welcome; onClose: () => void }) {
  return (
    <Modal title="Admission done" onClose={onClose} footer={<Link className={btnPrimary} href={`/admin/crm/students/${w.student.id}`} onClick={onClose}>Open the student</Link>}>
      <p className="text-lg font-bold text-[#07133B]">{w.student.name} <span className="text-[#0056D2]">{w.student.roll}</span></p>
      {w.problem && <p role="alert" className="mt-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{w.problem}</p>}
      {w.app && <p className={`mt-2 rounded-xl px-4 py-3 text-sm ${w.app.ok ? 'bg-[#E7F6EE] text-[#0F7A4E]' : 'bg-[#FEF4E8] text-[#A1450F]'}`}>{w.app.text}</p>}
      <h4 className="mt-4 mb-1 text-xs font-semibold text-gray-600">{w.invoice ? `Send the welcome message and invoice ${w.invoice}` : 'Send the welcome message'}</h4>
      <p className="mb-3 whitespace-pre-line rounded-xl border border-[#E5E9F2] bg-[#F7F9FB] px-4 py-3 text-sm text-gray-800">{w.message}{w.path && <span className="block text-[#0056D2]">(link to the invoice)</span>}</p>
      {w.path ? <ShareButtons path={w.path} phone={w.phone} email={w.email} subject={w.subject} message={w.message} /> : <WhatsApp phone={w.phone} text={w.message} label="Send on WhatsApp" />}
    </Modal>
  );
}
