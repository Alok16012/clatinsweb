'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { adminFetch } from '@/lib/adminFetch';
import { inr, invoiceTotals, INVOICE_STATUSES, PAYMENT_MODES, statusMeta, todayISO, type Invoice, type InvoiceItem, type InvoicePayment } from '@/lib/crm';
import { Badge, btnGhost, btnPrimary, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';

export type InvoiceDraft = Omit<Invoice, 'id' | 'created_at' | 'number' | 'total' | 'paid'> & { id?: number; number?: string };
export type StudentOption = { id: number; name: string; phone: string; email: string; city: string; batch_name: string; fee_total: number };

const blankItem: InvoiceItem = { description: '', qty: 1, rate: 0 };
const blankPayment = (): InvoicePayment => ({ date: todayISO(), amount: 0, mode: 'Cash', reference: '' });

export default function InvoiceEditor({ initial, students }: { initial: InvoiceDraft; students: StudentOption[] }) {
  const router = useRouter();
  const [inv, setInv] = useState<InvoiceDraft>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [saved, setSaved] = useState('');
  const isNew = !inv.id;
  const t = useMemo(() => invoiceTotals(inv), [inv]);

  const set = <K extends keyof InvoiceDraft>(k: K, v: InvoiceDraft[K]) => { setInv((p) => ({ ...p, [k]: v })); setSaved(''); };
  const setItem = (i: number, patch: Partial<InvoiceItem>) => set('items', inv.items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const setPay = (i: number, patch: Partial<InvoicePayment>) => set('payments', inv.payments.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  function pickStudent(id: string) {
    const s = students.find((x) => String(x.id) === id);
    if (!s) { set('student_id', null); return; }
    setInv((p) => ({
      ...p, student_id: s.id, bill_name: s.name, bill_phone: s.phone, bill_email: s.email, bill_address: p.bill_address || s.city,
      items: p.items.some((it) => it.description) ? p.items : [{ description: `Course fee — ${s.batch_name || 'CLATians program'}`, qty: 1, rate: s.fee_total }],
    }));
  }

  async function save(extra?: Partial<InvoiceDraft>) {
    setBusy(true); setErr('');
    const body = { ...inv, ...extra };
    try {
      const res = await adminFetch(isNew ? '/api/admin/crm/invoices' : `/api/admin/crm/invoices/${inv.id}`, {
        method: isNew ? 'POST' : 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save');
      const saved: Invoice = data.invoice;
      if (isNew) { router.replace(`/admin/crm/invoices/${saved.id}`); router.refresh(); return; }
      setInv({ ...saved }); setSaved('Saved ✓'); router.refresh();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  async function remove() {
    if (!inv.id || !confirm(`Delete invoice ${inv.number}? This cannot be undone. Use “Cancel invoice” to keep a record instead.`)) return;
    const res = await adminFetch(`/api/admin/crm/invoices/${inv.id}`, { method: 'DELETE' });
    if (res.ok) { router.push('/admin/crm/invoices'); router.refresh(); } else alert('Could not delete');
  }

  const st = statusMeta(INVOICE_STATUSES, t.status);

  return (
    <div className="max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
        <div>
          <Link href="/admin/crm/invoices" className="text-xs font-semibold text-gray-500 hover:text-[#0056D2]">← Invoices</Link>
          <h1 className="text-2xl font-bold text-[#07133B] mt-1 flex items-center gap-3">
            {isNew ? 'New invoice' : inv.number}
            {!isNew && <Badge {...st} />}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          {saved && <span className="text-sm font-semibold text-[#0F7A4E]">{saved}</span>}
          {!isNew && <Link href={`/admin/crm/invoices/${inv.id}/print`} target="_blank" className={btnSecondary}>🖨 Print / PDF</Link>}
          <button onClick={() => save()} disabled={busy} className={btnPrimary}>{busy ? 'Saving…' : isNew ? 'Create invoice' : 'Save'}</button>
        </div>
      </div>

      {err && <div className="mb-4 rounded-lg px-4 py-2.5 text-sm bg-red-50 text-red-700 border border-red-100">{err}</div>}

      <div className="grid xl:grid-cols-[1fr_300px] gap-5 items-start">
        <div className="space-y-5">
          {/* Bill to */}
          <section className="bg-white rounded-xl border border-gray-100 p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="font-semibold text-gray-900">Bill to</h2>
              <select className={`${inputCls} max-w-[260px]`} value={inv.student_id ?? ''} onChange={(e) => pickStudent(e.target.value)} aria-label="Pick enrolled student">
                <option value="">Pick enrolled student (optional)</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.phone}</option>)}
              </select>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div><label className={labelCls}>Name *</label><input className={inputCls} value={inv.bill_name} onChange={(e) => set('bill_name', e.target.value)} /></div>
              <div><label className={labelCls}>Phone</label><input className={inputCls} value={inv.bill_phone} onChange={(e) => set('bill_phone', e.target.value)} /></div>
              <div><label className={labelCls}>Email</label><input className={inputCls} value={inv.bill_email} onChange={(e) => set('bill_email', e.target.value)} /></div>
              <div><label className={labelCls}>Address / City</label><input className={inputCls} value={inv.bill_address} onChange={(e) => set('bill_address', e.target.value)} /></div>
            </div>
          </section>

          {/* Items */}
          <section className="bg-white rounded-xl border border-gray-100 p-5">
            <h2 className="font-semibold text-gray-900 mb-3">Items</h2>
            <div className="hidden sm:grid grid-cols-[1fr_80px_130px_110px_32px] gap-2 text-xs font-semibold text-gray-500 mb-1.5 px-0.5">
              <span>Description</span><span>Qty</span><span>Rate (₹)</span><span className="text-right">Amount</span><span />
            </div>
            <div className="space-y-2">
              {inv.items.map((it, i) => (
                <div key={i} className="grid grid-cols-[1fr_32px] sm:grid-cols-[1fr_80px_130px_110px_32px] gap-2 items-center">
                  <input className={inputCls} value={it.description} onChange={(e) => setItem(i, { description: e.target.value })} placeholder="e.g. Target Batch CLAT 2027 — 1st instalment" />
                  <input type="number" min={0} className={`${inputCls} hidden sm:block`} value={it.qty} onChange={(e) => setItem(i, { qty: Number(e.target.value) })} aria-label="Quantity" />
                  <input type="number" min={0} className={`${inputCls} col-start-1 sm:col-start-auto`} value={it.rate} onChange={(e) => setItem(i, { rate: Number(e.target.value) })} aria-label="Rate" />
                  <span className="hidden sm:block text-right text-sm font-semibold text-gray-900">{inr((Number(it.qty) || 0) * (Number(it.rate) || 0))}</span>
                  <button onClick={() => set('items', inv.items.filter((_, j) => j !== i))} className="row-start-1 col-start-2 sm:row-start-auto sm:col-start-auto w-8 h-8 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600" aria-label="Remove item">×</button>
                </div>
              ))}
            </div>
            <button onClick={() => set('items', [...inv.items, { ...blankItem }])} className={`${btnGhost} mt-3`}>+ Add item</button>

            <div className="grid sm:grid-cols-2 gap-3 mt-4 pt-4 border-t border-gray-100">
              <div><label className={labelCls}>Discount / scholarship (₹)</label><input type="number" min={0} className={inputCls} value={inv.discount} onChange={(e) => set('discount', Number(e.target.value))} /></div>
              <div><label className={labelCls}>GST / tax (%)</label><input type="number" min={0} step="0.01" className={inputCls} value={inv.tax_percent} onChange={(e) => set('tax_percent', Number(e.target.value))} /></div>
            </div>
          </section>

          {/* Payments */}
          <section className="bg-white rounded-xl border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-gray-900">Payments received</h2>
              <span className="text-xs text-gray-500">Record cash, UPI, cheque or bank payments</span>
            </div>
            {inv.payments.length === 0 && <p className="text-sm text-gray-500 mb-2">No payment recorded yet.</p>}
            <div className="space-y-2">
              {inv.payments.map((p, i) => (
                <div key={i} className="grid grid-cols-2 sm:grid-cols-[140px_120px_150px_1fr_32px] gap-2 items-center">
                  <input type="date" className={inputCls} value={p.date} onChange={(e) => setPay(i, { date: e.target.value })} aria-label="Payment date" />
                  <input type="number" min={0} className={inputCls} value={p.amount} onChange={(e) => setPay(i, { amount: Number(e.target.value) })} aria-label="Amount" placeholder="Amount" />
                  <select className={inputCls} value={p.mode} onChange={(e) => setPay(i, { mode: e.target.value })} aria-label="Mode">
                    {PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}
                  </select>
                  <input className={inputCls} value={p.reference} onChange={(e) => setPay(i, { reference: e.target.value })} placeholder="Receipt / UTR / cheque no." aria-label="Reference" />
                  <button onClick={() => set('payments', inv.payments.filter((_, j) => j !== i))} className="w-8 h-8 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600" aria-label="Remove payment">×</button>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              <button onClick={() => set('payments', [...inv.payments, blankPayment()])} className={btnGhost}>+ Record payment</button>
              {t.balance > 0 && <button onClick={() => set('payments', [...inv.payments, { ...blankPayment(), amount: t.balance }])} className={btnGhost}>+ Full balance ({inr(t.balance)})</button>}
            </div>
          </section>

          <section className="bg-white rounded-xl border border-gray-100 p-5">
            <label className={labelCls}>Notes on invoice (terms, instalment plan…)</label>
            <textarea rows={3} className={inputCls} value={inv.notes} onChange={(e) => set('notes', e.target.value)} />
          </section>
        </div>

        {/* Summary */}
        <aside className="xl:sticky xl:top-4 space-y-4">
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div><label className={labelCls}>Invoice date</label><input type="date" className={inputCls} value={inv.date} onChange={(e) => set('date', e.target.value)} /></div>
              <div><label className={labelCls}>Due date</label><input type="date" className={inputCls} value={inv.due_date} onChange={(e) => set('due_date', e.target.value)} /></div>
            </div>
            <dl className="text-sm space-y-1.5">
              <div className="flex justify-between"><dt className="text-gray-500">Subtotal</dt><dd>{inr(t.subtotal)}</dd></div>
              {t.discount > 0 && <div className="flex justify-between"><dt className="text-gray-500">Discount</dt><dd>− {inr(t.discount)}</dd></div>}
              {t.tax > 0 && <div className="flex justify-between"><dt className="text-gray-500">GST ({inv.tax_percent}%)</dt><dd>{inr(t.tax)}</dd></div>}
              <div className="flex justify-between pt-2 border-t border-gray-100 font-bold text-gray-900"><dt>Total</dt><dd>{inr(t.total)}</dd></div>
              <div className="flex justify-between text-[#0F7A4E]"><dt>Paid</dt><dd>{inr(t.paid)}</dd></div>
              <div className="flex justify-between font-bold" style={{ color: t.balance > 0 ? '#B42318' : '#0F7A4E' }}><dt>Balance due</dt><dd>{inr(Math.max(t.balance, 0))}</dd></div>
            </dl>
          </div>
          {!isNew && (
            <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-2">
              {inv.status !== 'cancelled'
                ? <button onClick={() => save({ status: 'cancelled' })} disabled={busy} className={`${btnSecondary} w-full`}>Cancel invoice</button>
                : <button onClick={() => save({ status: '' })} disabled={busy} className={`${btnSecondary} w-full`}>Restore invoice</button>}
              <button onClick={remove} className="w-full text-sm font-semibold text-red-600 py-2 hover:underline">Delete invoice</button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
