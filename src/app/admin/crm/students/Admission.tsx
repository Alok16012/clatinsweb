'use client';
import Link from 'next/link';
import { btnPrimary, inputCls, labelCls } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import { ShareButtons } from '@/components/crm/BillFields';
import ListSelect from '@/components/crm/ListSelect';
import WhatsApp from '@/components/crm/WhatsApp';
import type { Welcome } from '@/lib/admission';

export type Fee = { fee: string; paid_now: string; pay_mode: string; pay_ref: string };
export const NO_FEE: Fee = { fee: '', paid_now: '', pay_mode: '', pay_ref: '' };

/** The fee part of an admission. The invoice and receipt are made from it. */
export function FeeFields({ value: f, onChange, billed }: { value: Fee; onChange: (f: Fee) => void; billed?: string }) {
  if (billed) return <p className="mt-4 rounded-xl bg-[#F2F6FF] px-4 py-3 text-sm text-gray-800">Invoice {billed} is already made for this person, so no new one is needed.</p>;
  const set = (p: Partial<Fee>) => onChange({ ...f, ...p });
  return (
    <fieldset className="mt-4 rounded-xl border border-[#DCE6FF] bg-[#F7F9FF] p-4">
      <legend className="px-1 text-sm font-bold text-[#07133B]">Fee</legend>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="block"><span className={labelCls}>Fee agreed (₹)</span><input type="number" min={0} className={inputCls} value={f.fee} onChange={(e) => set({ fee: e.target.value })} /></label>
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
      <h4 className="mt-4 mb-1 text-xs font-semibold text-gray-600">{w.invoice ? `Send the welcome message and invoice ${w.invoice}` : 'Send the welcome message'}</h4>
      <p className="mb-3 whitespace-pre-line rounded-xl border border-[#E5E9F2] bg-[#F7F9FB] px-4 py-3 text-sm text-gray-800">{w.message}{w.path && <span className="block text-[#0056D2]">(link to the invoice)</span>}</p>
      {w.path ? <ShareButtons path={w.path} phone={w.phone} email={w.email} subject={w.subject} message={w.message} /> : <WhatsApp phone={w.phone} text={w.message} label="Send on WhatsApp" />}
    </Modal>
  );
}
