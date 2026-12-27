import { inr } from '@/lib/crm';

export type Series = { name: string; color: string; values: number[] };
export const BLUE = '#0056D2', ORANGE = '#D9730D'; // checked together for colour-blind readers
const show = (n: number, money: boolean) => (money ? inr(n) : n.toLocaleString('en-IN'));
/** 1200 → 1.2K, 250000 → 2.5L, for the axis only. */
const short = (n: number, money: boolean) => {
  const r = (x: number) => String(Math.round(x * 10) / 10);
  return (money ? '₹' : '') + (n >= 1e7 ? `${r(n / 1e7)}Cr` : n >= 1e5 ? `${r(n / 1e5)}L` : n >= 1e4 ? `${r(n / 1e3)}K` : n.toLocaleString('en-IN'));
};
function ceiling(max: number) {
  if (max <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 5, 8, 10].map((m) => m * p).find((v) => v >= max && Number.isInteger(v / 4)) ?? 20 * p;
}
const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <figure className="bg-white rounded-2xl border border-[#E5E9F2] p-5 break-inside-avoid"><figcaption className="mb-4 font-bold text-[#07133B]">{title}</figcaption>{children}</figure>
);

/** Columns over time. Point at (or tab to) a column for its numbers. */
export function Columns({ title, labels, series, money = false, empty }: { title: string; labels: string[]; series: Series[]; money?: boolean; empty: string }) {
  const max = Math.max(0, ...series.flatMap((s) => s.values));
  if (!max) return <Card title={title}><p className="py-12 text-center text-sm text-gray-500">{empty}</p></Card>;
  const top = ceiling(max), every = Math.ceil(labels.length / 8);
  return (
    <Card title={title}>
      {series.length > 1 && <ul className="mb-3 flex gap-4 text-xs text-gray-700">{series.map((s) => <li key={s.name} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />{s.name}</li>)}</ul>}
      <div className="flex gap-2">
        <div aria-hidden className="relative h-44 w-12 shrink-0 text-right text-[11px] text-gray-500">{[4, 3, 2, 1, 0].map((i) => <span key={i} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 - i * 25}%` }}>{short((top / 4) * i, money)}</span>)}</div>
        <div className="min-w-0 flex-1">
          <div className="relative h-44">
            {[0, 1, 2, 3, 4].map((i) => <div key={i} className="absolute inset-x-0 border-t border-gray-100" style={{ top: `${i * 25}%` }} />)}
            <div className="relative flex h-full">
              {labels.map((l, i) => (
                <div key={i} tabIndex={0} role="img" aria-label={`${l}: ${series.map((s) => `${series.length > 1 ? `${s.name} ` : ''}${show(s.values[i], money)}`).join(', ')}`} className="group relative flex h-full flex-1 items-end justify-center gap-[2px] px-[1px] outline-none hover:bg-[#F3F7FF] focus-visible:bg-[#F3F7FF]">
                  {series.map((s) => <span key={s.name} className="w-full max-w-6 rounded-t" style={{ height: `${(Math.max(0, s.values[i]) / top) * 100}%`, minHeight: s.values[i] > 0 ? 2 : 0, background: s.color }} />)}
                  <div className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-lg bg-[#07133B] px-3 py-2 text-xs text-white group-hover:block group-focus-visible:block ${i < labels.length / 3 ? 'left-0' : i > (labels.length * 2) / 3 ? 'right-0' : 'left-1/2 -translate-x-1/2'}`}><b className="block">{l}</b>{series.map((s) => <span key={s.name} className="block">{series.length > 1 && `${s.name}: `}{show(s.values[i], money)}</span>)}</div>
                </div>
              ))}
            </div>
          </div>
          <div aria-hidden className="mt-1.5 flex text-[11px] text-gray-500">{labels.map((l, i) => <span key={i} className="relative h-4 flex-1">{i % every === 0 && <span className={`absolute whitespace-nowrap ${labels.length > 12 ? 'left-0' : 'left-1/2 -translate-x-1/2'}`}>{l}</span>}</span>)}</div>
        </div>
      </div>
    </Card>
  );
}

/** Sideways bars for parts of a whole. */
export function Bars({ title, rows, money = false, empty, max = 8 }: { title: string; rows: { label: string; value: number }[]; money?: boolean; empty: string; max?: number }) {
  const live = rows.filter((r) => r.value > 0), rest = live.slice(max);
  const list = rest.length ? [...live.slice(0, max), { label: `${rest.length} others`, value: rest.reduce((s, r) => s + r.value, 0) }] : live;
  const top = Math.max(1, ...list.map((r) => r.value)), total = live.reduce((s, r) => s + r.value, 0);
  return (
    <Card title={title}>
      {!list.length ? <p className="py-8 text-center text-sm text-gray-500">{empty}</p> : (
        <ul className="space-y-3">{list.map((r) => (
          <li key={r.label} title={`${r.label}: ${show(r.value, money)}, ${Math.round((r.value / total) * 100)}% of the total`}>
            <div className="mb-1 flex justify-between gap-3 text-sm"><span className="truncate text-gray-700">{r.label}</span><b className="tabular-nums text-gray-900">{show(r.value, money)}</b></div>
            <div className="h-2.5 rounded-r bg-[#F2F5FA]"><div className="h-full rounded-r" style={{ width: `${(r.value / top) * 100}%`, background: BLUE }} /></div>
          </li>
        ))}</ul>
      )}
    </Card>
  );
}
