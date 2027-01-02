'use client';
import { useRouter } from 'next/navigation';
import { btnSecondary, inputCls } from '@/components/admin/AdminUI';
import { todayISO } from '@/lib/crm';
import { mayLeave } from './unsaved';

/** Day before, day after, or any date. `href` already has a query; the date is added to it. */
export default function DateNav({ date, href }: { date: string; href: string }) {
  const router = useRouter();
  const go = (to: string) => { if (to && mayLeave()) router.push(`${href}&date=${to}`); };
  const move = (n: number) => go(new Date(Date.parse(`${date}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10));
  return (
    <div className="print:hidden flex flex-wrap items-center gap-2 mb-4">
      <button className={btnSecondary} onClick={() => move(-1)} aria-label="Previous day">←</button>
      <input type="date" aria-label="Date" className={`${inputCls} !w-auto`} max={todayISO()} value={date} onChange={(e) => go(e.target.value)} />
      <button className={btnSecondary} onClick={() => move(1)} disabled={date >= todayISO()} aria-label="Next day">→</button>
    </div>
  );
}
