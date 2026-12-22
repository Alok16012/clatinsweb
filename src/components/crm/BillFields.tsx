'use client';
import { useMemo, useState } from 'react';
import { billTotals, INDIAN_STATES, inr, taxLines, type Invoice, type InvoiceItem, type Quotation } from '@/lib/crm';
import { btnGhost, inputCls, labelCls } from '@/components/admin/AdminUI';

/** Everything an invoice form and a quotation form share: customer, items, discount, tax, terms. */
export type BillDraft = Pick<Invoice & Quotation, 'date' | 'lead_id' | 'bill_name' | 'bill_guardian' | 'bill_phone' | 'bill_email' | 'bill_address' | 'bill_state' | 'bill_gstin' | 'items' | 'discount' | 'tax_percent' | 'notes' | 'terms'>;
export type CatalogItem = { label: string; rate: number };

const card = 'bg-white rounded-2xl border border-[#E5E9F2] p-5';

/** Number box that lets you clear it while typing. */
export function NumInput({ value, onChange, label, disabled }: { value: number; onChange: (n: number) => void; label: string; disabled?: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input type="number" min={0} step="any" inputMode="decimal" aria-label={label} disabled={disabled} className={inputCls}
      value={draft ?? (value || '')} placeholder="0"
      onChange={(e) => { setDraft(e.target.value); onChange(Number(e.target.value) || 0); }} onBlur={() => setDraft(null)} />
  );
}

export default function BillFields({ d, set, catalog, disabled }: {
  d: BillDraft; set: (patch: Partial<BillDraft>) => void; catalog: CatalogItem[]; disabled?: boolean;
}) {
  const setItem = (i: number, patch: Partial<InvoiceItem>) => set({ items: d.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) });
  const field = (label: string, key: 'bill_name' | 'bill_guardian' | 'bill_phone' | 'bill_email' | 'bill_gstin', type = 'text') => (
    <label className="block"><span className={labelCls}>{label}</span><input type={type} className={inputCls} value={d[key]} onChange={(e) => set({ [key]: e.target.value })} /></label>
  );

  return (
    <fieldset disabled={disabled} className="space-y-5 min-w-0">
      <section className={card}>
        <h2 className="font-bold text-[#07133B] mb-3">Student / customer</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {field('Name *', 'bill_name')}
          {field('Parent / guardian', 'bill_guardian')}
          {field('Phone', 'bill_phone', 'tel')}
          {field('Email', 'bill_email', 'email')}
          <label className="block sm:col-span-2"><span className={labelCls}>Address</span><textarea rows={2} className={inputCls} value={d.bill_address} onChange={(e) => set({ bill_address: e.target.value })} /></label>
          <label className="block"><span className={labelCls}>State (decides CGST/SGST or IGST)</span>
            <select className={inputCls} value={d.bill_state} onChange={(e) => set({ bill_state: e.target.value })}>
              <option value="">Not set</option>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          {field('GSTIN (only for business customers)', 'bill_gstin')}
        </div>
      </section>

      <section className={card}>
        <h2 className="font-bold text-[#07133B] mb-3">Items</h2>
        <datalist id="crm-catalog">{catalog.map((c) => <option key={c.label} value={c.label}>{c.rate ? inr(c.rate) : ''}</option>)}</datalist>
        <div className="space-y-3">
          {d.items.map((it, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_36px] sm:grid-cols-[1fr_64px_110px_90px_36px] gap-2 items-end border-b border-gray-100 pb-3 sm:border-0 sm:pb-0">
              <label className="col-span-3 sm:col-span-1 block"><span className={labelCls}>Description</span>
                <input list="crm-catalog" className={inputCls} value={it.description} placeholder="Pick a batch or type"
                  onChange={(e) => {
                    const hit = catalog.find((c) => c.label === e.target.value);
                    setItem(i, { description: e.target.value, ...(hit?.rate && !it.rate ? { rate: hit.rate } : {}) });
                  }} />
              </label>
              <label className="block"><span className={labelCls}>Qty</span><NumInput label="Quantity" value={it.qty} onChange={(qty) => setItem(i, { qty })} /></label>
              <label className="block"><span className={labelCls}>Rate (₹)</span><NumInput label="Rate" value={it.rate} onChange={(rate) => setItem(i, { rate })} /></label>
              <span className="hidden sm:block text-right text-sm font-semibold pb-3">{inr(it.qty * it.rate)}</span>
              <button type="button" onClick={() => set({ items: d.items.filter((_, j) => j !== i) })} disabled={d.items.length === 1} aria-label={`Remove item ${i + 1}`} className="h-10 w-9 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30">×</button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => set({ items: [...d.items, { description: '', qty: 1, rate: 0 }] })} className={`${btnGhost} mt-3`}>+ Add item</button>
        <div className="grid sm:grid-cols-2 gap-3 mt-4 pt-4 border-t border-gray-100">
          <label className="block"><span className={labelCls}>Discount / scholarship (₹)</span><NumInput label="Discount" value={d.discount} onChange={(discount) => set({ discount })} /></label>
          <label className="block"><span className={labelCls}>GST (%)</span><NumInput label="GST percent" value={d.tax_percent} onChange={(tax_percent) => set({ tax_percent })} /></label>
        </div>
      </section>

      <section className={`${card} grid gap-3`}>
        <label className="block"><span className={labelCls}>Notes for the customer (instalment plan, what is included)</span><textarea rows={3} className={inputCls} value={d.notes} onChange={(e) => set({ notes: e.target.value })} /></label>
        <label className="block"><span className={labelCls}>Terms &amp; conditions</span><textarea rows={4} className={inputCls} value={d.terms} onChange={(e) => set({ terms: e.target.value })} /></label>
      </section>
    </fieldset>
  );
}

export function Summary({ d, homeState, children }: { d: BillDraft; homeState: string; children?: React.ReactNode }) {
  const t = useMemo(() => billTotals(d), [d]);
  const row = (k: string, v: string, cls = '') => <div key={k} className={`flex justify-between gap-3 ${cls}`}><dt>{k}</dt><dd>{v}</dd></div>;
  return (
    <dl className="text-sm space-y-1.5 text-gray-600">
      {row('Subtotal', inr(t.subtotal))}
      {t.discount > 0 && row('Discount', `− ${inr(t.discount)}`)}
      {taxLines(t.tax, d.tax_percent, d.bill_state, homeState).map((l) => row(l.label, inr(l.amount)))}
      {row('Total', inr(t.total), 'pt-2 border-t border-gray-100 font-bold text-base text-[#07133B]')}
      {children}
    </dl>
  );
}

/** Send the customer their private link, or copy it. */
export function ShareButtons({ path, phone, email, message, subject, onSent }: { path: string; phone: string; email: string; message: string; subject: string; onSent?: () => void }) {
  const [copied, setCopied] = useState(false);
  const cls = 'flex-1 text-center rounded-xl px-3 py-2.5 text-sm font-semibold';
  const text = () => `${message}\n${window.location.origin}${path}`;
  const digits = phone.replace(/\D/g, '').replace(/^0+/, '');
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={digits.length < 10} className={`${cls} text-[#0F7A4E] bg-[#CAF4DE] disabled:opacity-50`} title={digits.length < 10 ? 'Add a phone number first' : ''}
        onClick={() => { window.open(`https://wa.me/${digits.length === 10 ? `91${digits}` : digits}?text=${encodeURIComponent(text())}`, '_blank', 'noopener'); onSent?.(); }}>WhatsApp</button>
      <button type="button" disabled={!email} className={`${cls} text-[#0056D2] bg-[#E7EEFF] disabled:opacity-50`} title={email ? '' : 'Add an email first'}
        onClick={() => { window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text())}`; onSent?.(); }}>Email</button>
      <button type="button" className={`${cls} text-gray-700 bg-gray-100`}
        onClick={() => navigator.clipboard.writeText(`${window.location.origin}${path}`).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); })}>{copied ? 'Copied' : 'Copy link'}</button>
    </div>
  );
}
