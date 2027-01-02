'use client';
import { inputCls, labelCls } from '@/components/admin/AdminUI';
import { PAY_MODES, type PayMode } from '@/lib/office';

type Value = { salary: number | string; pay_mode: PayMode; day_rate: number | string; rate_online: number | string; rate_offline: number | string };

/** How someone is paid. Teachers by the month, the day or the class; everyone else by the month. */
export default function PayFields({ value: v, onChange, teacher }: { value: Value; onChange: (patch: Partial<Value>) => void; teacher: boolean }) {
  const mode = teacher ? v.pay_mode : 'monthly';
  const amount = (key: 'salary' | 'day_rate' | 'rate_online' | 'rate_offline', label: string) => (
    <label><span className={labelCls}>{label}</span><input type="number" min={0} className={inputCls} value={v[key] || ''} onChange={(e) => onChange({ [key]: e.target.value })} /></label>
  );
  return (
    <>
      {teacher && <label><span className={labelCls}>Salary is paid</span><select className={inputCls} value={mode} onChange={(e) => onChange({ pay_mode: e.target.value as PayMode })}>{PAY_MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select></label>}
      {mode === 'monthly' && amount('salary', 'Monthly salary (₹)')}
      {mode === 'daily' && amount('day_rate', 'For one day (₹)')}
      {mode === 'class' && <>{amount('rate_online', 'One online class (₹)')}{amount('rate_offline', 'One offline class (₹)')}
        <p className="sm:col-span-2 text-xs text-gray-500">Online classes are counted from the live classes in the app. Write the offline ones once a day in Staff attendance.</p></>}
    </>
  );
}
