'use client';
import { useState } from 'react';
import { btnGhost, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';
import { fmtDate, inr, splitFee, todayISO, type Installment } from '@/lib/crm';

/** Fee in parts: split it equally by month, then change any date or amount. */
export default function Instalments({ total, plan, dues, onChange }: { total: number; plan: Installment[]; dues: Installment[]; onChange: (p: Installment[]) => void }) {
  const [parts, setParts] = useState(3);
  const [first, setFirst] = useState(todayISO());
  const sum = Math.round(plan.reduce((s, p) => s + (Number(p.amount) || 0), 0) * 100) / 100;
  const set = (i: number, patch: Partial<Installment>) => onChange(plan.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  // Earliest first, as payments fill them.
  const left = (p: Installment) => (plan.filter((x) => x.date === p.date).length === 1 ? dues.find((d) => d.date === p.date)?.amount ?? 0 : null);
  return (
    <section className="bg-white rounded-2xl border border-[#E5E9F2] p-5">
      <h2 className="font-bold text-[#07133B] mb-3">Instalments</h2>
      <div className="flex flex-wrap items-end gap-2">
        <label><span className={labelCls}>How many</span><input type="number" min={2} max={24} className={`${inputCls} !w-24`} value={parts || ''} onChange={(e) => setParts(Number(e.target.value))} /></label>
        <label><span className={labelCls}>First one on</span><input type="date" className={`${inputCls} !w-auto`} value={first} onChange={(e) => setFirst(e.target.value)} /></label>
        <button type="button" className={btnSecondary} disabled={!(total > 0) || parts < 2 || !first} onClick={() => onChange(splitFee(total, parts, first))}>{plan.length ? 'Split again' : 'Split monthly'}</button>
        {plan.length > 0 && <button type="button" className={btnGhost} onClick={() => onChange([])}>Remove instalments</button>}
      </div>
      {plan.length > 0 && <div className="mt-4 space-y-2">
        {plan.map((p, i) => { const due = sum === total ? left(p) : null; return (
          <div key={i} className="flex flex-wrap items-center gap-2 text-sm"><span className="w-6 text-gray-500">{i + 1}.</span>
            <input type="date" aria-label={`Date of instalment ${i + 1}`} className={`${inputCls} !w-40`} value={p.date} onChange={(e) => set(i, { date: e.target.value })} />
            <input type="number" min={0} step="any" aria-label={`Amount of instalment ${i + 1}`} className={`${inputCls} !w-32`} value={p.amount || ''} onChange={(e) => set(i, { amount: Number(e.target.value) })} />
            {due !== null && (due === 0 ? <span className="text-xs font-semibold text-[#0F7A4E]">Paid</span> : p.date && p.date < todayISO() ? <span className="text-xs font-semibold text-[#B42318]">{inr(due)} overdue</span> : due < p.amount ? <span className="text-xs text-gray-500">{inr(due)} left</span> : null)}
            <button type="button" aria-label={`Remove instalment ${i + 1}`} className="text-xl text-gray-400 hover:text-red-600" onClick={() => onChange(plan.filter((_, j) => j !== i))}>×</button></div>
        ); })}
        <button type="button" className={btnGhost} onClick={() => onChange([...plan, { date: '', amount: Math.max(0, Math.round((total - sum) * 100) / 100) }])}>+ Add instalment</button>
        {sum !== total && <p role="alert" className="text-sm font-semibold text-[#B42318]">These add up to {inr(sum)}, but the total is {inr(total)}. Change an amount or split again.</p>}
        {sum === total && dues[0]?.date && <p className="text-sm text-gray-600">Next to pay: {inr(dues[0].amount)} by {fmtDate(dues[0].date)}.</p>}
      </div>}
    </section>
  );
}
