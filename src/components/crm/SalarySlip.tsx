import type { ReactNode } from 'react';
import { amountInWords, fmtDate, type CrmSettings } from '@/lib/crm';
import { monthLabel, type Entry, type Slip } from '@/lib/office';
import { BLUE, caption, cell, INK, money, Sheet, Signature } from './BillDocument';

/** The printed salary slip, on the same A4 paper as invoices. Net pay is always the amount in the accounts. */
export default function SalarySlip({ entry, slip: p, account, s }: { entry: Entry; slip: Slip; account: string; s: CrmSettings }) {
  const mode = p.pay_mode ?? 'monthly', advance = p.advance ?? 0, worked = p.present + p.leave + p.half / 2;
  const adjust = Math.round((entry.amount - (p.due + p.extra - p.less - advance)) * 100) / 100;
  const off = p.absent + p.half / 2 + p.beforeJoining, cut = mode === 'monthly' ? Math.max(0, p.salary - p.due) : 0;
  // Rounding to whole rupees stays on the last line, so the slip always adds up.
  const online = Math.round((p.online ?? 0) * (p.rate_online ?? 0) * 100) / 100;
  const main: [string, number][] = mode === 'class' ? [[`Online classes (${p.online} × ${money(p.rate_online ?? 0)})`, online], [`Offline classes (${p.offline} × ${money(p.rate_offline ?? 0)})`, Math.round((p.due - online) * 100) / 100]]
    : mode === 'daily' ? [[`Days worked (${worked} × ${money(p.day_rate ?? 0)})`, p.due]] : [['Monthly salary', p.salary]];
  const earned: [string, number][] = [...main, ...(p.extra ? [[p.extra_note || 'Bonus', p.extra] as [string, number]] : []), ...(adjust > 0 ? [['Other adjustment', adjust] as [string, number]] : [])];
  const taken: [string, number][] = [...(cut ? [[`Unpaid days (${off})`, cut] as [string, number]] : []), ...(p.less ? [[p.less_note || 'Other deduction', p.less] as [string, number]] : []), ...(advance ? [['Advance taken back', advance] as [string, number]] : []), ...(adjust < 0 ? [['Other adjustment', -adjust] as [string, number]] : [])];
  const sum = (x: [string, number][]) => x.reduce((n, [, v]) => n + v, 0);
  const days: [string, number][] = [['Days in month', p.days], ['Present', p.present], ['Half days', p.half], ['Paid leave', p.leave], ['Holidays', p.holiday], ['Absent', p.absent], ...(p.beforeJoining ? [['Before joining', p.beforeJoining] as [string, number]] : []), ...(p.notMarked ? [['Not marked', p.notMarked] as [string, number]] : [])];
  const about: [string, string][] = [['Designation', p.designation || '—'], ...(p.joined ? [['Date of joining', fmtDate(p.joined)] as [string, string]] : []), ['Paid on', fmtDate(entry.date)], ['Paid through', [account, entry.reference].filter(Boolean).join(' · ') || '—']];
  const side = (title: string, rows: [string, number][], total: string, empty: string): ReactNode => (
    <div className="flex flex-col rounded-lg border border-gray-200 overflow-hidden">
      <div className="flex justify-between px-4 py-2 font-semibold text-white" style={{ background: INK }}><span>{title}</span><span>Amount (₹)</span></div>
      <div className="flex-1 px-4 py-1">{rows.length ? rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2 border-b border-gray-100 last:border-0"><span>{k}</span><span className="tabular-nums font-medium" style={{ color: INK }}>{cell(v)}</span></div>) : <p className="py-2 text-[#5B6785]">{empty}</p>}</div>
      <div className="flex justify-between px-4 py-2 font-bold bg-[#F5F8FF]" style={{ color: INK }}><span>{total}</span><span className="tabular-nums">{cell(sum(rows))}</span></div>
    </div>
  );
  return (
    <Sheet s={s} title="Salary Slip" meta={[['Month', monthLabel(entry.salary_month)], ['Slip no.', `SAL-${entry.salary_month.replace('-', '')}-${entry.id}`]]} footer="This is a computer-generated salary slip.">
      <section className="mt-6 rounded-lg border border-[#CFDCF7] bg-[#F5F8FF] p-4 flex flex-col sm:flex-row print:flex-row justify-between gap-4">
        <div><div className={caption}>Employee</div><div className="mt-1 text-[17px] font-bold" style={{ color: INK }}>{p.name}</div></div>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-2">{about.map(([k, v]) => <div key={k}><dt className="text-[11px] text-[#5B6785]">{k}</dt><dd className="font-semibold" style={{ color: INK }}>{v}</dd></div>)}</dl>
      </section>
      <section className="mt-5"><div className={caption}>Attendance</div>
        <dl className="mt-2 flex flex-wrap gap-2">{days.map(([k, v]) => <div key={k} className="flex-1 min-w-[78px] rounded-lg border border-gray-200 px-2 py-2 text-center"><dd className="text-[16px] font-bold" style={{ color: INK }}>{v}</dd><dt className="text-[10.5px] text-[#5B6785]">{k}</dt></div>)}</dl></section>
      <section className="mt-5 grid sm:grid-cols-2 print:grid-cols-2 gap-4">{side('Earnings', earned, 'Total earnings', '')}{side('Deductions', taken, 'Total deductions', 'No deduction')}</section>
      <section className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-lg px-5 py-4 text-white" style={{ background: BLUE, breakInside: 'avoid' }}>
        <div><div className="font-semibold">Net salary paid</div><div className="text-[11.5px]">{amountInWords(entry.amount)}</div></div><div className="text-[26px] font-bold tabular-nums">{money(entry.amount)}</div>
      </section>
      <section className="mt-10 flex items-end justify-between gap-8" style={{ breakInside: 'avoid' }}>
        <div className="w-[170px] text-center border-t border-gray-400 pt-1 text-[11px] font-semibold">Employee signature</div><Signature s={s} />
      </section>
    </Sheet>
  );
}
