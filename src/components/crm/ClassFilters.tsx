'use client';
import { useRouter } from 'next/navigation';
import { inputCls, labelCls } from '@/components/admin/AdminUI';
import { todayISO } from '@/lib/crm';

/** Filters shared by the two live-class attendance screens (students and teachers). */
export const same = (v: string, picked: string) => !picked || v === picked;

/** From and to. A new date loads the page again. */
export function DateRange({ base, from, to }: { base: string; from: string; to: string }) {
  const router = useRouter(), go = (a: string, b: string) => a && b && router.push(`${base}&from=${a}&to=${b}`);
  const field = (label: string, value: string, onChange: (v: string) => void) => <label><span className={labelCls}>{label}</span><input type="date" className={`${inputCls} !w-auto`} max={todayISO()} value={value} onChange={(e) => onChange(e.target.value)} /></label>;
  return <>{field('From', from, (v) => go(v, v > to ? v : to))}{field('To', to, (v) => go(v < from ? v : from, v))}</>;
}

/** A dropdown of the values there are, or a search box when `search` is given. */
export function Pick({ label, value, onChange, all, values = [], search }: { label: string; value: string; onChange: (v: string) => void; all?: string; values?: (string | [string, string])[]; search?: string }) {
  const options = [...new Map(values.filter((v) => v && v[0]).map((v) => (typeof v === 'string' ? [v, v] : v) as [string, string])).entries()];
  return (
    <label className="w-full sm:w-44"><span className={labelCls}>{label}</span>
      {search ? <input className={inputCls} placeholder={search} value={value} onChange={(e) => onChange(e.target.value)} />
        : <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}><option value="">{all}</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}
    </label>
  );
}
