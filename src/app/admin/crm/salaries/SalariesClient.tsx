'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge, btnPrimary, btnSecondary, inputCls, labelCls, StatCard } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import WhatsApp from '@/components/crm/WhatsApp';
import { BulkPick, useBulk } from '@/components/crm/Bulk';
import { adminApi } from '@/lib/adminApi';
import { fmtDate, inr, todayISO } from '@/lib/crm';
import { downloadCsv } from '@/lib/csv';
import { addMonths, monthLabel, type Entry, type MoneyAccount, type PayMode } from '@/lib/office';

export type SalaryRow = { id: number; name: string; designation: string; pay: string; mode: PayMode; online: number; offline: number; /** Advance not yet taken back. */ advance: number; present: number; half: number; absent: number; leave: number; notMarked: number; due: number; phone: string; slipPath: string; paid: Entry | null };

export type AdvancePerson = { id: number; name: string; active: boolean; given: number; left: number };
type Advance = { member_id: number; amount: string; date: string; account_id: number; reference: string; note: string };
/** What is handed over when the advance is taken back as far as the salary allows. */
const toPay = (r: SalaryRow) => r.due - Math.min(r.advance, r.due);

export default function SalariesClient({ rows, people, month, institute, accounts, withoutSalary }: { people: AdvancePerson[]; institute: string; rows: SalaryRow[]; month: string; accounts: MoneyAccount[]; withoutSalary: string[] }) {
  const router = useRouter();
  const now = todayISO().slice(0, 7);
  const [pay, setPay] = useState<{ row: SalaryRow; extra: string; extra_note: string; less: string; less_note: string; advance: string; date: string; account_id: number; reference: string; note: string } | null>(null);
  const [give, setGive] = useState<Advance | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const go = (m: string) => m && router.push(`/admin/crm/salaries?month=${m}`);
  const net = pay ? pay.row.due + (Number(pay.extra) || 0) - (Number(pay.less) || 0) - (Number(pay.advance) || 0) : 0;
  const canPay = !!pay && (net > 0 || (net === 0 && Number(pay.advance) > 0)) && Number(pay.advance) <= pay.row.advance;
  const unpaid = rows.filter((r) => !r.paid);

  async function save() {
    if (!pay) return;
    setBusy(true); setErr('');
    try { await adminApi('/api/admin/crm/salaries', 'POST', { ...pay, row: undefined, advance: Number(pay.advance) || 0, member_id: pay.row.id, month }); setPay(null); router.refresh(); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  async function saveAdvance() {
    setBusy(true); setErr('');
    try { await adminApi('/api/admin/crm/salaries/advance', 'POST', give); setGive(null); router.refresh(); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  const openAdvance = (member_id = 0) => { setErr(''); setGive({ member_id, amount: '', date: todayISO(), account_id: accounts[0]?.id ?? 0, reference: '', note: '' }); };
  const owing = people.filter((p) => p.left > 0);
  const bulk = useBulk(rows, (r) => (r.paid || !(r.due > 0) ? null : r.id), (r) => r.name);
  const payMany = (account_id: number, from: string) => confirm(`Mark the salary of ${bulk.names()} as paid from ${from} today? Total ${inr(bulk.chosen.reduce((s, r) => s + toPay(r), 0))}, after taking back advances, without any bonus or other deduction. Pay the money yourself.`)
    && bulk.each('marked as paid', (r) => adminApi('/api/admin/crm/salaries', 'POST', { member_id: r.id, month, date: todayISO(), account_id }), 1);
  const exportCsv = () => downloadCsv(`salaries-${month}`, ['Name', 'Role', 'Pay', 'Online classes', 'Offline classes', 'Present', 'Half days', 'Absent', 'Paid leave', 'Not marked', 'Salary for this month', 'Advance left', 'Paid', 'Paid on'],
    rows.map((r) => [r.name, r.designation, r.pay, r.online, r.offline, r.present, r.half, r.absent, r.leave, r.notMarked, r.due, r.advance, r.paid?.amount ?? 0, r.paid?.date ?? '']));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <button className={btnSecondary} onClick={() => go(addMonths(month, -1))} aria-label="Previous month">←</button>
        <input type="month" aria-label="Month" className={`${inputCls} !w-auto`} max={now} value={month} onChange={(e) => go(e.target.value)} />
        <button className={btnSecondary} onClick={() => go(addMonths(month, 1))} disabled={month >= now} aria-label="Next month">→</button>
        <span className="flex-1" /><button className={btnPrimary} disabled={!accounts.length} onClick={() => openAdvance()}>+ Give advance</button><button className={btnSecondary} onClick={exportCsv}>Export CSV</button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-4 max-w-3xl">
        <StatCard label={`Paid for ${monthLabel(month)}`} value={inr(rows.reduce((s, r) => s + (r.paid?.amount ?? 0), 0))} tone="#0F7A4E" />
        <StatCard label="Still to pay" value={inr(unpaid.reduce((s, r) => s + toPay(r), 0))} hint={`${unpaid.length} ${unpaid.length === 1 ? 'person' : 'people'}`} tone="#B42318" />
        <StatCard label="Advances to take back" value={inr(owing.reduce((s, p) => s + p.left, 0))} hint={`${owing.length} ${owing.length === 1 ? 'person' : 'people'}`} tone="#A1450F" />
      </div>
      {bulk.bar(<><span className="text-sm text-[#07133B]">{inr(bulk.chosen.reduce((s, r) => s + toPay(r), 0))} to pay</span><BulkPick label="Mark as paid from" options={accounts.map((a) => ({ value: String(a.id), label: a.name }))} onPick={(v, l) => payMany(Number(v), l)} /></>)}
      <div className="bg-white rounded-2xl border border-[#E5E9F2] overflow-x-auto">
        <table className="w-full text-sm min-w-[1000px]">
          <thead><tr className="text-xs text-gray-500 border-b border-gray-100 text-right"><th className="pl-4 w-8">{bulk.allBox}</th><th className="px-4 py-3 text-left">Name</th>{['Pay', 'Online classes', 'Offline classes', 'Present', 'Half', 'Absent', 'Leave', 'Not marked', 'For this month', 'Advance'].map((h) => <th key={h} className="px-3 py-3 font-semibold">{h}</th>)}<th className="px-4" /></tr></thead>
          <tbody className="divide-y divide-gray-50">
            {rows.length === 0 && <tr><td colSpan={13} className="px-4 py-12 text-center text-gray-500">Nobody has a salary for this month. Salaries are set under Team &amp; access.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="text-right">
                <td className="pl-4">{bulk.box(r)}</td>
                <td className="px-4 py-3 text-left whitespace-nowrap"><div className="font-semibold text-gray-900">{r.name}</div><div className="text-xs text-gray-500">{r.designation}</div></td>
                <td className="px-3 text-xs max-w-[170px]">{r.pay || '—'}</td><td className="px-3">{r.mode === 'class' || r.online ? r.online : ''}</td><td className="px-3">{r.mode === 'class' || r.offline ? r.offline : ''}</td><td className="px-3">{r.present}</td><td className="px-3">{r.half}</td><td className="px-3">{r.absent}</td><td className="px-3">{r.leave}</td>
                <td className="px-3" style={r.notMarked ? { color: '#A1450F', fontWeight: 600 } : undefined}>{r.notMarked}</td><td className="px-3 font-bold">{inr(r.due)}</td><td className="px-3 whitespace-nowrap" style={{ color: '#A1450F' }}>{r.paid ? (r.paid.advance_cut ? `− ${inr(r.paid.advance_cut)}` : '') : r.advance ? `− ${inr(Math.min(r.advance, r.due))}` : ''}</td>
                <td className="px-4 py-3 whitespace-nowrap">{r.paid ? <span className="inline-flex flex-col items-end"><Badge label={`Paid ${inr(r.paid.amount)}`} color="#0F7A4E" bg="#CAF4DE" /><span className="text-[11px] text-gray-500 mt-0.5">{fmtDate(r.paid.date)}</span><span className="mt-1.5 flex gap-1.5"><Link href={`/admin/crm/salaries/${r.paid.id}`} className="rounded-lg bg-[#E7EEFF] px-3 py-1.5 text-xs font-semibold text-[#0056D2]">Salary slip</Link>{r.phone && <WhatsApp phone={r.phone} label="Send slip" text={() => `Dear ${r.name}, your salary of ${inr(r.paid!.amount)} for ${monthLabel(month)} has been paid. Salary slip: ${window.location.origin}${r.slipPath}\n${institute}`} />}</span></span>
                  : <button className={btnPrimary} onClick={() => { setErr(''); setPay({ row: r, extra: '', extra_note: '', less: '', less_note: '', advance: r.advance ? String(Math.min(r.advance, r.due)) : '', date: todayISO(), account_id: accounts[0]?.id ?? 0, reference: '', note: '' }); }}>Mark as paid</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-gray-500">Monthly: absent days, half of each half day, and days before joining are taken off. Paid leave, holidays and days not marked are not. Daily: only days marked present, half day or paid leave are paid. Per class: online classes come from the app, offline ones from Staff attendance.</p>
      {withoutSalary.length > 0 && <p className="mt-1 text-xs text-gray-500">No salary set: {withoutSalary.join(', ')}.</p>}

      {owing.length > 0 && <section className="mt-6 bg-white rounded-2xl border border-[#E5E9F2] max-w-3xl"><h2 className="px-5 py-3.5 font-bold text-[#07133B] border-b border-[#E5E9F2]">Advances</h2>
        <ul className="divide-y divide-gray-50">{owing.map((p) => <li key={p.id} className="px-5 py-3 flex flex-wrap items-center gap-3 text-sm"><span className="flex-1 font-semibold text-gray-900">{p.name}{!p.active && <span className="font-normal text-gray-500"> (left)</span>}</span><span className="text-xs text-gray-600">Given {inr(p.given)}, taken back {inr(p.given - p.left)}</span><b className="text-[#A1450F]">{inr(p.left)} left</b></li>)}</ul>
        <p className="px-5 py-3 text-xs text-gray-500 border-t border-[#E5E9F2]">Each advance is an expense in Accounts, and can be changed or deleted there.</p></section>}

      {give && (
        <Modal title="Give salary advance" onClose={() => setGive(null)} footer={<button className={btnPrimary} onClick={saveAdvance} disabled={busy || !give.member_id || !(Number(give.amount) > 0)}>{busy ? 'Saving…' : 'Save advance'}</button>}>
          {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
          <p className="text-sm text-gray-600 mb-3">This records the money. Pay it yourself. It comes off the next salary by itself.</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <label><span className={labelCls}>Person</span><select className={inputCls} value={give.member_id} onChange={(e) => setGive({ ...give, member_id: Number(e.target.value) })}><option value={0}>Choose</option>{people.filter((p) => p.active).map((p) => <option key={p.id} value={p.id}>{p.name}{p.left ? ` (${inr(p.left)} left from before)` : ''}</option>)}</select></label>
            <label><span className={labelCls}>Advance (₹)</span><input type="number" min={0} className={inputCls} value={give.amount} onChange={(e) => setGive({ ...give, amount: e.target.value })} /></label>
            <label><span className={labelCls}>Date</span><input type="date" max={todayISO()} className={inputCls} value={give.date} onChange={(e) => setGive({ ...give, date: e.target.value })} /></label>
            <label><span className={labelCls}>Paid from</span><select className={inputCls} value={give.account_id} onChange={(e) => setGive({ ...give, account_id: Number(e.target.value) })}>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
            <label><span className={labelCls}>UTR / cheque no.</span><input className={inputCls} value={give.reference} onChange={(e) => setGive({ ...give, reference: e.target.value })} /></label>
            <label><span className={labelCls}>Note</span><input className={inputCls} value={give.note} onChange={(e) => setGive({ ...give, note: e.target.value })} /></label>
          </div>
        </Modal>
      )}
      {pay && (
        <Modal title={`${pay.row.name}: ${monthLabel(month)}`} onClose={() => setPay(null)} footer={<button className={btnPrimary} onClick={save} disabled={busy || !canPay}>{busy ? 'Saving…' : `Mark ${inr(Math.max(0, net))} as paid`}</button>}>
          {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
          <p className="text-sm text-gray-600 mb-3">This records the payment and makes the salary slip. Pay the money yourself.</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <p className="sm:col-span-2 flex justify-between rounded-xl bg-[#F7F9FB] px-4 py-3 text-sm"><span>{pay.row.mode === 'class' ? `${pay.row.online} online and ${pay.row.offline} offline classes` : 'Salary after attendance'}<span className="block text-xs text-gray-500">{pay.row.pay}</span></span><b>{inr(pay.row.due)}</b></p>
            <label><span className={labelCls}>Bonus or extra (₹)</span><input type="number" min={0} className={inputCls} value={pay.extra} onChange={(e) => setPay({ ...pay, extra: e.target.value })} /></label>
            <label><span className={labelCls}>What for?</span><input className={inputCls} placeholder="Bonus" value={pay.extra_note} onChange={(e) => setPay({ ...pay, extra_note: e.target.value })} /></label>
            <label><span className={labelCls}>Take off (₹)</span><input type="number" min={0} className={inputCls} value={pay.less} onChange={(e) => setPay({ ...pay, less: e.target.value })} /></label>
            <label><span className={labelCls}>What for?</span><input className={inputCls} placeholder="PF, TDS" value={pay.less_note} onChange={(e) => setPay({ ...pay, less_note: e.target.value })} /></label>
            {pay.row.advance > 0 && <label className="sm:col-span-2"><span className={labelCls}>Take back from the advance (₹)</span><input type="number" min={0} max={pay.row.advance} className={inputCls} value={pay.advance} onChange={(e) => setPay({ ...pay, advance: e.target.value })} /><span className="mt-1 block text-xs text-gray-500">{inr(pay.row.advance)} is left. What is not taken now comes off a later salary.</span></label>}
            <p className="sm:col-span-2 flex justify-between rounded-xl bg-[#E7EEFF] px-4 py-3 font-bold text-[#0056D2]"><span>To pay</span><span>{inr(net)}</span></p>
            <label><span className={labelCls}>Date</span><input type="date" max={todayISO()} className={inputCls} value={pay.date} onChange={(e) => setPay({ ...pay, date: e.target.value })} /></label>
            <label><span className={labelCls}>Paid from</span><select className={inputCls} value={pay.account_id} onChange={(e) => setPay({ ...pay, account_id: Number(e.target.value) })}>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
            <label><span className={labelCls}>UTR / cheque no.</span><input className={inputCls} value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} /></label>
            <label className="sm:col-span-2"><span className={labelCls}>Note for the accounts</span><input className={inputCls} value={pay.note} onChange={(e) => setPay({ ...pay, note: e.target.value })} /></label>
          </div>
        </Modal>
      )}
    </div>
  );
}
