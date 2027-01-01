'use client';
import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { btnGhost, btnSecondary, inputCls } from '@/components/admin/AdminUI';

/**
 * Ticking rows and doing one thing to all of them, the same way on every CRM list.
 * Only rows that are on screen count, so a filter can never hide what is about to change.
 */
export function useBulk<T>(shown: T[], idOf: (item: T) => number | string | null, nameOf: (item: T) => string) {
  const router = useRouter();
  const [picked, setPicked] = useState<Set<number | string>>(new Set());
  const [busy, setBusy] = useState('');
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const can = shown.filter((x) => idOf(x) !== null), chosen = can.filter((x) => picked.has(idOf(x)!));
  const clear = () => setPicked(new Set());

  /** Runs `job` and shows what it says. The ticks go away only if it worked. */
  async function once(job: () => Promise<string>) {
    setBusy('Saving…'); setNote(null);
    try { setNote({ ok: true, text: await job() }); clear(); router.refresh(); }
    catch (e) { setNote({ ok: false, text: (e as Error).message }); } finally { setBusy(''); }
  }
  /** Runs `job` on each ticked row, a few at a time. Rows that could not be done stay ticked, with the reason. */
  async function each(done: string, job: (item: T) => Promise<unknown>, atOnce = 3) {
    const todo = [...chosen], failed: [T, string][] = [];
    let n = 0;
    setNote(null); setBusy(`0 of ${todo.length}…`);
    const worker = async () => {
      for (let item = todo.shift(); item !== undefined; item = todo.shift()) {
        try { await job(item); } catch (e) { failed.push([item, (e as Error).message]); }
        setBusy(`${++n} of ${chosen.length}…`);
      }
    };
    await Promise.all(Array.from({ length: atOnce }, worker));
    setPicked(new Set(failed.map(([x]) => idOf(x)!))); setBusy('');
    const why = [...new Set(failed.map(([, m]) => m))].map((m) => `${failed.filter(([, x]) => x === m).map(([x]) => nameOf(x)).join(', ')}: ${m}`);
    setNote({ ok: !failed.length, text: [`${n - failed.length} ${done}.`, ...why].join(' ') });
    router.refresh();
  }
  const box = (x: T) => {
    const id = idOf(x);
    return id === null ? null : <input type="checkbox" aria-label={`Select ${nameOf(x)}`} checked={picked.has(id)} onChange={(e) => setPicked((p) => { const s = new Set(p); if (e.target.checked) s.add(id); else s.delete(id); return s; })} />;
  };
  const allBox = <input type="checkbox" aria-label="Select all shown" disabled={!can.length} checked={can.length > 0 && chosen.length === can.length} onChange={(e) => setPicked(new Set(e.target.checked ? can.map((x) => idOf(x)!) : []))} />;
  const names = () => `${chosen.slice(0, 5).map(nameOf).join(', ')}${chosen.length > 5 ? ` and ${chosen.length - 5} more` : ''}`;
  const bar = (actions: ReactNode) => <>
    {note && <p role={note.ok ? 'status' : 'alert'} className={`mb-3 rounded-xl px-4 py-2.5 text-sm font-semibold ${note.ok ? 'bg-[#E7F6EE] text-[#0F7A4E]' : 'bg-[#FEF4E8] text-[#A1450F]'}`}>{note.text}</p>}
    {chosen.length > 0 && (
      <div className="sticky top-0 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#B8D0FF] bg-[#E7EEFF] px-4 py-2.5">
        <b className="text-sm text-[#07133B]" aria-live="polite">{busy || `${chosen.length} selected`}</b>
        <fieldset disabled={!!busy} className="contents">{actions}</fieldset>
        <button className={`${btnGhost} ml-auto`} disabled={!!busy} onClick={clear}>Clear</button>
      </div>
    )}
  </>;
  return { chosen, clear, busy: !!busy, once, each, box, allBox, names, bar };
}

/** A dropdown that acts as soon as something is picked, and then goes back to its title. */
export function BulkPick({ label, options, onPick }: { label: string; options: { value: string; label: string }[]; onPick: (value: string, label: string) => void }) {
  return (
    <select aria-label={label} value="" className={`${inputCls} !w-auto !py-2`} onChange={(e) => { const o = options.find((x) => x.value === e.target.value); if (o) onPick(o.value, o.label); }}>
      <option value="">{label}…</option>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}
export const BulkButton = ({ onClick, danger, children }: { onClick: () => void; danger?: boolean; children: ReactNode }) =>
  <button type="button" onClick={onClick} className={danger ? 'px-3 py-2 rounded-xl text-sm font-semibold text-[#B42318] bg-white border border-[#F6CFCB] hover:bg-[#FEE4E2] disabled:opacity-60' : `${btnSecondary} !bg-white !px-3 !py-2`}>{children}</button>;
