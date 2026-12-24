'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, btnPrimary, btnSecondary, inputCls, labelCls, StatCard } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import { adminApi } from '@/lib/adminApi';
import { fmtDate, inr, todayISO } from '@/lib/crm';
import { downloadCsv } from '@/lib/csv';
import { addMonths, monthLabel, type Entry, type MoneyAccount } from '@/lib/office';

export type SalaryRow = { id: number; name: string; designation: string; salary: number; present: number; half: number; absent: number; leave: number; notMarked: number; beforeJoining: number; due: number; paid: Entry | null };

export default function SalariesClient({ rows, month, accounts, withoutSalary }: { rows: SalaryRow[]; month: string; accounts: MoneyAccount[]; withoutSalary: string[] }) {
  const router = useRouter();
  const now = todayISO().slice(0, 7);
  const [pay, setPay] = useState<{ row: SalaryRow; amount: string; date: string; account_id: number; reference: string; note: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const go = (m: string) => m && router.push(`/admin/crm/salaries?month=${m}`);
  const unpaid = rows.filter((r) => !r.paid);

  async function save() {
    if (!pay) return;
    setBusy(true); setErr('');
    try { await adminApi('/api/admin/crm/salaries', 'POST', { ...pay, row: undefined, member_id: pay.row.id, month }); setPay(null); router.refresh(); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  const exportCsv = () => downloadCsv(`salaries-${month}`, ['Name', 'Role', 'Monthly salary', 'Present', 'Half days', 'Absent', 'Paid leave', 'Not marked', 'Salary for this month', 'Paid', 'Paid on'],
    rows.map((r) => [r.name, r.designation, r.salary, r.present, r.half, r.absent, r.leave, r.notMarked, r.due, r.paid?.amount ?? 0, r.paid?.date ?? '']));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <button className={btnSecondary} onClick={() => go(addMonths(month, -1))} aria-label="Previous month">←</button>
        <input type="month" aria-label="Month" className={`${inputCls} !w-auto`} max={now} value={month} onChange={(e) => go(e.target.value)} />
        <button className={btnSecondary} onClick={() => go(addMonths(month, 1))} disabled={month >= now} aria-label="Next month">→</button>
        <span className="flex-1" /><button className={btnSecondary} onClick={exportCsv}>Export CSV</button>
      </div>
      <div className="grid grid-cols-2 gap-4 mb-4 max-w-xl">
        <StatCard label={`Paid for ${monthLabel(month)}`} value={inr(rows.reduce((s, r) => s + (r.paid?.amount ?? 0), 0))} tone="#0F7A4E" />
        <StatCard label="Still to pay" value={inr(unpaid.reduce((s, r) => s + r.due, 0))} hint={`${unpaid.length} ${unpaid.length === 1 ? 'person' : 'people'}`} tone="#B42318" />
      </div>
      <div className="bg-white rounded-2xl border border-[#E5E9F2] overflow-x-auto">
        <table className="w-full text-sm min-w-[840px]">
          <thead><tr className="text-xs text-gray-500 border-b border-gray-100 text-right"><th className="px-4 py-3 text-left">Name</th>{['Monthly salary', 'Present', 'Half', 'Absent', 'Leave', 'Not marked', 'For this month'].map((h) => <th key={h} className="px-3 py-3 font-semibold">{h}</th>)}<th className="px-4" /></tr></thead>
          <tbody className="divide-y divide-gray-50">
            {rows.length === 0 && <tr><td colSpan={9} className="px-4 py-12 text-center text-gray-500">Nobody has a salary for this month. Salaries are set under Team &amp; access.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="text-right">
                <td className="px-4 py-3 text-left"><div className="font-semibold text-gray-900">{r.name}</div><div className="text-xs text-gray-500">{r.designation}</div></td>
                <td className="px-3">{inr(r.salary)}</td><td className="px-3">{r.present}</td><td className="px-3">{r.half}</td><td className="px-3">{r.absent}</td><td className="px-3">{r.leave}</td>
                <td className="px-3" style={r.notMarked ? { color: '#A1450F', fontWeight: 600 } : undefined}>{r.notMarked}</td><td className="px-3 font-bold">{inr(r.due)}</td>
                <td className="px-4 whitespace-nowrap">{r.paid ? <span className="inline-flex flex-col items-end"><Badge label={`Paid ${inr(r.paid.amount)}`} color="#0F7A4E" bg="#CAF4DE" /><span className="text-[11px] text-gray-500 mt-0.5">{fmtDate(r.paid.date)}</span></span>
                  : <button className={btnPrimary} onClick={() => { setErr(''); setPay({ row: r, amount: String(r.due), date: todayISO(), account_id: accounts[0]?.id ?? 0, reference: '', note: '' }); }}>Mark as paid</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-gray-500">Absent days, half of each half day, and days before joining are taken off the salary. Paid leave, holidays and days not marked are not.</p>
      {withoutSalary.length > 0 && <p className="mt-1 text-xs text-gray-500">No salary set: {withoutSalary.join(', ')}.</p>}

      {pay && (
        <Modal title={`${pay.row.name}: ${monthLabel(month)}`} onClose={() => setPay(null)} footer={<button className={btnPrimary} onClick={save} disabled={busy || !(Number(pay.amount) > 0)}>{busy ? 'Saving…' : 'Mark as paid'}</button>}>
          {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
          <p className="text-sm text-gray-600 mb-3">This only records the payment. Pay the money yourself.</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <label><span className={labelCls}>Amount paid (₹)</span><input type="number" min={0} className={inputCls} value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></label>
            <label><span className={labelCls}>Date</span><input type="date" max={todayISO()} className={inputCls} value={pay.date} onChange={(e) => setPay({ ...pay, date: e.target.value })} /></label>
            <label><span className={labelCls}>Paid from</span><select className={inputCls} value={pay.account_id} onChange={(e) => setPay({ ...pay, account_id: Number(e.target.value) })}>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
            <label><span className={labelCls}>UTR / cheque no.</span><input className={inputCls} value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} /></label>
            <label className="sm:col-span-2"><span className={labelCls}>Note (bonus, advance taken off…)</span><input className={inputCls} value={pay.note} onChange={(e) => setPay({ ...pay, note: e.target.value })} /></label>
          </div>
        </Modal>
      )}
    </div>
  );
}
