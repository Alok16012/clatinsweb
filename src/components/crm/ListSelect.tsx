'use client';
import { createContext, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { inputCls, labelCls } from '@/components/admin/AdminUI';
import { adminApi } from '@/lib/adminApi';
import { batchChoices, LISTS, optionsOf, sameText, type BaseLists, type ListEdits, type ListName, type Option } from '@/lib/lists';
import type { Batch } from '@/lib/students';

type Action = 'add' | 'remove' | 'restore';
type Lists = { base: BaseLists; edits: ListEdits; admin: boolean; change: (list: ListName, action: Action, value: string) => Promise<void> };
const Ctx = createContext<Lists>({ base: LISTS, edits: {}, admin: false, change: async () => {} });

export function ListsProvider({ base, edits: saved, admin, children }: { base: BaseLists; edits: ListEdits; admin: boolean; children: ReactNode }) {
  // Changes made here win until the server sends a newer copy.
  const [local, setLocal] = useState<{ from: ListEdits; edits: ListEdits } | null>(null);
  const edits = local?.from === saved ? local.edits : saved;
  const value = useMemo<Lists>(() => ({
    base, edits, admin,
    change: async (list, action, v) => { const { lists } = await adminApi<{ lists: ListEdits }>('/api/admin/crm/lists', 'POST', { list, action, value: v }); setLocal({ from: saved, edits: lists }); },
  }), [base, edits, admin, saved]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useList(name: ListName) {
  const { base, edits, admin, change } = useContext(Ctx);
  const lists = useMemo(() => optionsOf(base[name], edits[name]), [base, edits, name]);
  return { ...lists, admin, change: (action: Action, value: string) => change(name, action, value) };
}

type Common = { label: string; hideLabel?: boolean; value: string; onChange: (value: string, option?: Option) => void; /** The empty choice; null when something is always chosen. */ blank?: string | null; placeholder?: string; disabled?: boolean; className?: string };

/** A CRM dropdown. Admins can add and remove choices inside it; everyone else only picks. `free` also allows typing. */
export default function ListSelect({ list, omit, ...rest }: Common & { list: ListName; free?: boolean; omit?: string[] }) {
  const { shown, removed, admin, change } = useList(list);
  return <Picker {...rest} options={omit ? shown.filter((o) => !omit.includes(o.value)) : shown} removed={removed}
    edit={admin ? { add: async (v) => { await change('add', v); return v; }, remove: (o) => change('remove', o.value), restore: (o) => change('restore', o.value) } : undefined} />;
}

/** The website's batches under their courses, with the classroom batches made in the CRM. The value is the batch name. */
export function BatchSelect({ batches, ...rest }: Common & { batches: Pick<Batch, 'id' | 'name' | 'course' | 'active'>[] }) {
  const router = useRouter();
  const { shown, removed, admin, change } = useList('programs');
  const [made, setMade] = useState<string[]>([]);
  const options = useMemo(() => {
    const site = batchChoices(shown).map((o): Option => ({ ...o, group: o.parent ?? o.group, parent: undefined }));
    const gone = new Set(removed.map((o) => o.value.toLowerCase()));
    const own = [...batches.filter((b) => b.active), ...made.filter((n) => !batches.some((b) => sameText(b.name, n))).map((name) => ({ name, course: '' }))].filter((b) => !gone.has(b.name.toLowerCase()) && !site.some((o) => sameText(o.value, b.name)));
    const out: Option[] = [];
    for (const g of [...new Set(site.map((o) => o.group!))]) {
      const inside = site.filter((o) => o.group === g);
      out.push(...inside, ...own.filter((b) => b.course && (sameText(b.course, g) || inside.some((o) => sameText(o.value, b.course)))).map((b) => ({ value: b.name, label: b.name, group: g })));
    }
    return [...out, ...own.filter((b) => !out.some((o) => o.value === b.name)).map((b) => ({ value: b.name, label: b.name, group: 'Other batches' }))];
  }, [shown, removed, batches, made]);
  const rowOf = (o: Option) => batches.find((b) => sameText(b.name, o.value));

  return <Picker {...rest} options={options} removed={removed.filter((o) => o.parent || shown.every((x) => x.parent !== o.value))}
    edit={admin ? {
      add: async (name) => { await adminApi('/api/admin/crm/batches', 'POST', { name }); setMade((m) => [...m, name]); router.refresh(); return name; },
      remove: async (o) => {
        const row = rowOf(o);
        // A website batch is only hidden here; one made in the CRM is deleted, unless students are in it.
        if (shown.some((x) => x.value === o.value)) return change('remove', o.value);
        if (!row) throw new Error('This batch was just added. Reload the page, then remove it.');
        await adminApi(`/api/admin/crm/batches/${row.id}`, 'DELETE'); setMade((m) => m.filter((n) => n !== o.value)); router.refresh();
      },
      restore: (o) => change('restore', o.value),
    } : undefined} />;
}

type Edit = { add: (name: string) => Promise<string>; remove: (o: Option) => Promise<void>; restore: (o: Option) => Promise<void> };

function Picker({ label, hideLabel, value, onChange, blank = 'Not known', placeholder, disabled, className = '', free, options, removed, edit }: Common & { free?: boolean; options: Option[]; removed: Option[]; edit?: Edit }) {
  const id = useId(), box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value) ?? removed.find((o) => o.value === value);
  const close = (focus = true) => { setOpen(false); if (focus) box.current?.querySelector('button')?.focus(); };
  const toggle = { type: 'button' as const, disabled, 'aria-haspopup': 'dialog' as const, 'aria-expanded': open, onClick: () => setOpen((o) => !o) };
  const arrow = <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-gray-500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 8 4 4 4-4" /></svg>;

  return (
    <div className={`min-w-0 ${className}`}>
      {!hideLabel && <label id={`${id}-l`} htmlFor={id} className={labelCls}>{label}</label>}
      <div ref={box} className="relative">
        {free ? <>
          <input id={id} aria-label={hideLabel ? label : undefined} disabled={disabled} className={`${inputCls} !pr-10`} value={value} placeholder={placeholder} autoComplete="off"
            onChange={(e) => onChange(e.target.value, options.find((o) => o.value === e.target.value))} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); } }} />
          <button {...toggle} aria-label={`Show choices: ${label}`} className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl hover:bg-gray-50">{arrow}</button>
        </> : (
          <button id={id} {...toggle} aria-label={hideLabel ? `${label}: ${current?.label ?? (value || blank)}` : undefined} aria-labelledby={hideLabel ? undefined : `${id}-l ${id}`} className={`${inputCls} flex items-center justify-between gap-2 text-left disabled:opacity-60`}>
            <span className={`truncate ${value ? '' : 'text-gray-500'}`}>{current?.label ?? (value || blank)}</span>{arrow}
          </button>
        )}
      </div>
      {open && !disabled && <Panel anchor={box} label={label} value={value} blank={free ? undefined : blank ?? undefined} options={options} removed={removed} edit={edit} onClose={close} onPick={(v, o) => { onChange(v, o); close(); }} />}
    </div>
  );
}

function Panel({ anchor, label, value, blank, options, removed, edit, onPick, onClose }: { anchor: React.RefObject<HTMLDivElement | null>; label: string; value: string; blank?: string; options: Option[]; removed: Option[]; edit?: Edit; onPick: (v: string, o?: Option) => void; onClose: (focus?: boolean) => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<CSSProperties>({ visibility: 'hidden' });
  const [q, setQ] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [bin, setBin] = useState(false);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const found = options.filter((o) => words.every((w) => `${o.label} ${o.parent ?? ''} ${o.group ?? ''}`.toLowerCase().includes(w)));
  const search = options.length > 8;

  // Fixed to the screen, so a scrolling form never cuts it off.
  useLayoutEffect(() => {
    const put = () => {
      const r = anchor.current?.getBoundingClientRect();
      if (!r) return;
      const width = Math.min(Math.max(r.width, 300), window.innerWidth - 16), below = window.innerHeight - r.bottom - 12, above = r.top - 12, up = below < 280 && above > below;
      setPlace({ position: 'fixed', width, left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)), maxHeight: Math.min(400, up ? above : below), ...(up ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }) });
    };
    put();
    window.addEventListener('scroll', put, true); window.addEventListener('resize', put);
    return () => { window.removeEventListener('scroll', put, true); window.removeEventListener('resize', put); };
  }, [anchor]);
  useEffect(() => {
    const away = (e: MouseEvent) => { const t = e.target as Node; if (!panel.current?.contains(t) && !anchor.current?.contains(t)) onClose(false); };
    // Caught before the form behind it, which closes on Escape too.
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose(); } };
    document.addEventListener('mousedown', away); window.addEventListener('keydown', esc, true);
    return () => { document.removeEventListener('mousedown', away); window.removeEventListener('keydown', esc, true); };
  });
  useEffect(() => { const p = panel.current; (p?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? p?.querySelector<HTMLElement>('[data-choice]'))?.focus(); }, []);

  async function run(key: string, fn: () => Promise<unknown>) {
    setBusy(key); setErr('');
    try { await fn(); } catch (e) { setErr((e as Error).message); } finally { setBusy(''); }
  }
  const add = () => { const v = name.replace(/\s+/g, ' ').trim(); if (v && edit) run('+', async () => { onPick(await edit.add(v)); }); };
  function keys(e: React.KeyboardEvent) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const all = [...(panel.current?.querySelectorAll<HTMLElement>('[data-choice]') ?? [])];
    e.preventDefault(); all[Math.max(0, Math.min(all.length - 1, all.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus();
  }
  const row = 'flex-1 min-w-0 rounded-lg px-3 py-2 text-left text-sm hover:bg-[#F2F6FF] focus:bg-[#F2F6FF] focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#B8D0FF]';
  const on = 'bg-[#E7EEFF] font-semibold text-[#0056D2]';

  return createPortal(
    <div ref={panel} role="dialog" aria-label={label} onKeyDown={keys} onMouseDown={(e) => e.stopPropagation()} style={place} className="z-[70] flex flex-col overflow-hidden rounded-xl border border-[#DCE4F0] bg-white text-gray-900 shadow-xl">
      {search && <div className="border-b border-gray-100 p-2"><input aria-label={`Search ${label}`} placeholder="Search" className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && found[0]) { e.preventDefault(); onPick(found[0].value, found[0]); } }} /></div>}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
        {blank !== undefined && !q && <div className="flex"><button type="button" data-choice aria-pressed={!value} className={`${row} ${value ? 'text-gray-500' : on}`} onClick={() => onPick('')}>{blank}</button></div>}
        {found.map((o, i) => (
          <div key={o.value}>
            {o.group && o.group !== found[i - 1]?.group && <p className="px-3 pt-2.5 pb-1 text-xs font-semibold text-gray-500">{o.group}</p>}
            <div className={`flex items-center gap-1 ${o.parent ? 'pl-4' : ''}`}>
              <button type="button" data-choice aria-pressed={o.value === value} className={`${row} ${o.value === value ? on : ''}`} onClick={() => onPick(o.value, o)}>{o.label}{o.hint && <span className="block text-xs font-normal text-gray-500">{o.hint}</span>}</button>
              {edit && !o.locked && <button type="button" disabled={!!busy} title="Remove from this dropdown" aria-label={`Remove ${o.label} from this dropdown`} className="h-9 w-9 shrink-0 rounded-lg text-lg leading-none text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40" onClick={() => run(o.value, () => edit.remove(o))}>{busy === o.value ? '…' : '×'}</button>}
            </div>
          </div>
        ))}
        {found.length === 0 && <p className="px-3 py-4 text-center text-sm text-gray-500">{q ? 'Nothing matches.' : 'Nothing here yet.'}</p>}
        {edit && removed.length > 0 && !q && (
          <div className="mt-1 border-t border-gray-100 pt-1">
            <button type="button" aria-expanded={bin} className="px-3 py-2 text-xs font-semibold text-gray-600 hover:text-[#0056D2]" onClick={() => setBin(!bin)}>{bin ? 'Hide removed' : `Removed (${removed.length})`}</button>
            {bin && removed.map((o) => <div key={o.value} className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-500"><span className="min-w-0 flex-1">{o.label}</span><button type="button" disabled={!!busy} className="shrink-0 text-xs font-semibold text-[#0056D2] hover:underline" onClick={() => run(o.value, () => edit.restore(o))}>Put back</button></div>)}
          </div>
        )}
      </div>
      {edit && (
        <div className="border-t border-gray-100 bg-[#F7F9FB] p-2">
          {err && <p role="alert" className="mb-1.5 px-1 text-xs text-red-600">{err}</p>}
          <div className="flex gap-2"><input aria-label={`New choice for ${label}`} placeholder="Add a new choice" maxLength={80} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
            <button type="button" disabled={!!busy || !name.trim()} onClick={add} className="shrink-0 rounded-xl bg-[#0056D2] px-3.5 text-sm font-semibold text-white hover:bg-[#0047B3] disabled:opacity-50">{busy === '+' ? 'Adding…' : '+ Add'}</button></div>
        </div>
      )}
    </div>, document.body);
}
