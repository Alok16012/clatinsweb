'use client';
import { useState } from 'react';
import { inputCls, labelCls } from '@/components/admin/AdminUI';
import { DISCOUNTS, inr, priced, type Discount } from '@/lib/crm';

/** Course discount, scholarship and additional discount, each in rupees or percent of `base`. */
export default function DiscountFields({ base, lines, onChange }: { base: number; lines: Discount[]; onChange: (lines: Discount[]) => void }) {
  const [typing, setTyping] = useState<{ label: string; text: string } | null>(null);
  const kinds = [...DISCOUNTS, ...lines.map((l) => l.label).filter((l) => !DISCOUNTS.includes(l))];
  const put = (label: string, line: Discount) => onChange(priced(kinds.flatMap((k) => (k === label ? [line] : lines.filter((l) => l.label === k))), base));
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {kinds.map((label) => {
        const l = lines.find((x) => x.label === label) ?? { label, amount: 0 }, percent = l.percent !== undefined, value = percent ? l.percent : l.amount;
        return (
          <div key={label}>
            <span className={labelCls}>{label}</span>
            <div className="flex">
              <input type="number" min={0} max={percent ? 100 : undefined} step="any" inputMode="decimal" aria-label={label} placeholder="0" className={`${inputCls} min-w-0 !rounded-r-none`} value={typing?.label === label ? typing.text : value || ''}
                onChange={(e) => { const n = Math.max(Number(e.target.value) || 0, 0); setTyping({ label, text: e.target.value }); put(label, percent ? { ...l, percent: Math.min(n, 100) } : { ...l, amount: n }); }} onBlur={() => setTyping(null)} />
              <select aria-label={`${label} in rupees or percent`} className={`${inputCls} !w-16 shrink-0 !rounded-l-none !border-l-0 !px-2`} value={percent ? '%' : '₹'} onChange={(e) => put(label, e.target.value === '%' ? { label, amount: 0, percent: Math.min(l.amount, 100) } : { label, amount: l.percent ?? 0 })}><option>₹</option><option>%</option></select>
            </div>
            {percent && l.amount > 0 && <span className="mt-1 block text-xs text-gray-600">{inr(l.amount)} off</span>}
          </div>
        );
      })}
    </div>
  );
}
