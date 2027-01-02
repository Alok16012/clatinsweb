'use client';
import { useState } from 'react';
import { adminApi } from '@/lib/adminApi';
import { INDIAN_STATES, type CrmSettings } from '@/lib/crm';
import { btnPrimary, inputCls, labelCls } from '@/components/admin/AdminUI';

type Field = [key: keyof CrmSettings, label: string, kind?: 'area' | 'number' | 'state' | 'date'];
const SECTIONS: [string, string, Field[]][] = [
  ['Institute', '', [['name', 'Name on documents *'], ['phone', 'Phone'], ['email', 'Email'], ['website', 'Website'], ['address', 'Address', 'area'], ['state', 'State (for GST)', 'state'], ['signatory', 'Signatory name']]],
  ['Tax', 'Leave GSTIN empty and GST at 0 if the institute is not GST registered.', [['gstin', 'GSTIN'], ['pan', 'PAN'], ['sac', 'SAC code'], ['tax_percent', 'Default GST (%)', 'number']]],
  ['Bank and UPI', 'Shown on unpaid invoices. With a UPI ID, invoices also get a scan-to-pay code for the exact balance.', [['account_name', 'Account name'], ['bank_name', 'Bank and branch'], ['account_number', 'Account number'], ['ifsc', 'IFSC'], ['upi_id', 'UPI ID']]],
  ['Late fine', 'Added by itself for every day an instalment is late, in the CRM and in the app, until the fee is paid. Put 0 a day to switch it off. Days before “Count from” are free, so nobody is charged for the past.', [['fine_per_day', 'Fine for each late day (₹)', 'number'], ['fine_max', 'Most for one instalment (₹, 0 = no limit)', 'number'], ['fine_from', 'Count from', 'date']]],
  ['Defaults for new documents', '', [['quote_valid_days', 'Quotation valid for (days)', 'number'], ['invoice_due_days', 'Invoice due after (days)', 'number'], ['quote_terms', 'Quotation terms', 'area'], ['invoice_terms', 'Invoice terms', 'area']]],
];

export default function SettingsForm({ initial }: { initial: CrmSettings }) {
  const [s, setS] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    try { setS((await adminApi<{ settings: CrmSettings }>('/api/admin/crm/settings', 'PUT', s)).settings); setMsg({ ok: true, text: 'Settings saved' }); }
    catch (err) { setMsg({ ok: false, text: (err as Error).message }); } finally { setBusy(false); }
  }
  const input = ([key, label, kind]: Field) => {
    const p = { className: inputCls, value: String(s[key]), onChange: (e: { target: { value: string } }) => setS({ ...s, [key]: e.target.value }) };
    return (
      <label key={key} className={`block ${kind === 'area' ? 'sm:col-span-2' : ''}`}><span className={labelCls}>{label}</span>
        {kind === 'area' ? <textarea rows={key === 'address' ? 2 : 4} {...p} /> : kind === 'state' ? <select {...p}>{INDIAN_STATES.map((x) => <option key={x}>{x}</option>)}</select> : <input type={kind === 'number' || kind === 'date' ? kind : 'text'} min={0} step="any" {...p} />}
      </label>
    );
  };
  return (
    <form onSubmit={save} className="space-y-5">
      {SECTIONS.map(([title, hint, fields]) => (
        <section key={title} className="bg-white rounded-2xl border border-[#E5E9F2] p-5">
          <h2 className="font-bold text-[#07133B]">{title}</h2>{hint && <p className="text-sm text-gray-500">{hint}</p>}
          <div className="grid sm:grid-cols-2 gap-3 mt-3">{fields.map(input)}</div>
        </section>
      ))}
      <div className="flex items-center gap-4"><button disabled={busy} className={btnPrimary}>{busy ? 'Saving…' : 'Save settings'}</button>{msg && <span role="status" className={`text-sm font-semibold ${msg.ok ? 'text-[#0F7A4E]' : 'text-red-600'}`}>{msg.text}</span>}</div>
    </form>
  );
}
