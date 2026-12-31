'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { btnSecondary, Panel } from '@/components/admin/AdminUI';
import { adminApi } from '@/lib/adminApi';
import type { HeldPayment } from '@/lib/appSync';
import { fmtDate, inr } from '@/lib/crm';

/** Fees paid in the app for an invoice that was already paid, cancelled or changed. */
export default function HeldPayments({ rows }: { rows: (HeldPayment & { number: string })[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState('');
  if (!rows.length) return null;
  async function settle(r: HeldPayment) {
    if (!confirm(`Has the ${inr(r.amount)} from ${r.name} been refunded, or recorded on an invoice?`)) return;
    setBusy(r.id);
    try { await adminApi('/api/admin/crm/invoices/app-paid', 'POST', { id: r.id }); router.refresh(); } catch (e) { alert((e as Error).message); } finally { setBusy(''); }
  }
  return (
    <div className="mb-6"><Panel title="Paid in the app, but not on an invoice">
      <p className="px-5 pt-3 text-sm text-gray-600">These invoices no longer had this much to pay when the money came in. Refund it or record it on the right invoice, then mark it settled.</p>
      <ul className="divide-y divide-gray-50">{rows.map((r) => (
        <li key={r.id} className="px-5 py-3 flex flex-wrap items-center gap-3 text-sm">
          <span className="flex-1 min-w-[180px]"><b className="block text-gray-900">{r.name}</b><span className="text-xs text-gray-500">{fmtDate(r.date)} · {r.reference}{r.number && <> · <Link className="text-[#0056D2]" href={`/admin/crm/invoices/${r.invoice_id}`}>{r.number}</Link></>}</span></span>
          <b>{inr(r.amount)}</b>
          <button className={btnSecondary} disabled={busy === r.id} onClick={() => settle(r)}>{busy === r.id ? 'Saving…' : 'Settled'}</button>
        </li>))}</ul>
    </Panel></div>
  );
}
