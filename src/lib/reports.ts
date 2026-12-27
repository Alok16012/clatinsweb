/** Report periods and counting (safe for client and server). */
import { todayISO } from './crm';
import { addMonths, isDate, monthDays, monthLabel } from './office';

export type Period = { key: string; label: string; from: string; to: string };
const DAY = 864e5;
export const shiftDay = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY) + 1;

export function periods(): Period[] {
  const t = todayISO(), m = t.slice(0, 7), prev = addMonths(m, -1), y = Number(t.slice(0, 4)) - (t.slice(5) < '04-01' ? 1 : 0);
  return [
    { key: 'today', label: 'Today', from: t, to: t },
    { key: 'yesterday', label: 'Yesterday', from: shiftDay(t, -1), to: shiftDay(t, -1) },
    { key: 'week', label: 'Last 7 days', from: shiftDay(t, -6), to: t },
    { key: 'month', label: 'This month', from: `${m}-01`, to: t },
    { key: 'last-month', label: 'Last month', from: `${prev}-01`, to: monthDays(prev).at(-1)! },
    { key: 'quarter', label: 'Last 90 days', from: shiftDay(t, -89), to: t },
    { key: 'year', label: `Year ${y}-${String(y + 1).slice(2)}`, from: `${y}-04-01`, to: t },
  ];
}
/** The chosen period: a ready one, or any two dates up to 3 years apart. This month when unclear. */
export function pickPeriod(q: { period?: string; from?: string; to?: string }): Period {
  if (isDate(q.from) && isDate(q.to) && q.from <= q.to && daysBetween(q.from, q.to) <= 1100) return { key: 'dates', label: 'Chosen dates', from: q.from, to: q.to };
  const all = periods();
  return all.find((p) => p.key === q.period) ?? all[3];
}
/** The same number of days just before. */
export const before = (p: Period) => { const to = shiftDay(p.from, -1); return { from: shiftDay(to, 1 - daysBetween(p.from, p.to)), to }; };
export const within = (d: string, p: { from: string; to: string }) => d >= p.from && d <= p.to;
/** The day in India of a stored time. */
export const dayOf = (iso: string) => (iso ? new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) : '');

/** Days up to 31 of them, months after that. */
export function buckets(p: Period): { label: string; from: string; to: string }[] {
  const n = daysBetween(p.from, p.to);
  if (n <= 31) return Array.from({ length: n }, (_, i) => { const d = shiftDay(p.from, i); return { label: new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }), from: d, to: d }; });
  const out = [];
  for (let m = p.from.slice(0, 7); m <= p.to.slice(0, 7); m = addMonths(m, 1)) out.push({ label: monthLabel(m, 'short'), from: `${m}-01` < p.from ? p.from : `${m}-01`, to: monthDays(m).at(-1)! > p.to ? p.to : monthDays(m).at(-1)! });
  return out;
}

export const sum = <T,>(rows: T[], f: (r: T) => number) => Math.round(rows.reduce((s, r) => s + f(r), 0) * 100) / 100;
export const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);
/** Groups rows by a name, biggest first. */
export function groupBy<T>(rows: T[], name: (r: T) => string, value: (r: T) => number = () => 1): { label: string; value: number; rows: T[] }[] {
  const map = new Map<string, T[]>();
  for (const r of rows) { const k = name(r) || 'Not known'; map.set(k, [...(map.get(k) ?? []), r]); }
  return [...map].map(([label, list]) => ({ label, value: sum(list, value), rows: list })).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
}
/** "12% more than the 30 days before" */
export function change(now: number, then: number, days: number): string {
  const what = days === 1 ? 'the day before' : `the ${days} days before`;
  if (!then) return now ? `None in ${what}` : `Also none in ${what}`;
  const p = Math.round(((now - then) / then) * 100);
  return p === 0 ? `Same as ${what}` : `${Math.abs(p)}% ${p > 0 ? 'more' : 'less'} than ${what}`;
}
