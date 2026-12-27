'use client';
import { useMemo, useState } from 'react';
import { btnPrimary, inputCls, labelCls } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import { adminApi } from '@/lib/adminApi';
import { LEAD_SOURCES } from '@/lib/crm';

const COLUMNS = ['name', 'phone', 'class', 'program', 'city', 'guardian_name', 'notes'] as const;
function parse(text: string) {
  const rows = text.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split('\t').map((c) => c.trim()));
  if (/^(student )?name$/i.test(rows[0]?.[0] ?? '')) rows.shift();
  return rows.map((r) => Object.fromEntries(COLUMNS.map((c, i) => [c, r[i] ?? ''])));
}

export default function ImportLeads({ team, sharing, onClose }: { team: string[]; sharing: boolean; onClose: () => void }) {
  const [sheet, setSheet] = useState('');
  const [source, setSource] = useState('list');
  const [to, setTo] = useState(sharing ? 'share' : '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<{ added: number; skipped: string[] } | null>(null);
  const rows = useMemo(() => parse(sheet), [sheet]);

  async function add() {
    setBusy(true); setErr('');
    try { setDone(await adminApi('/api/admin/crm/leads/import', 'POST', { rows, source, assign_to: to })); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  // A reload, so the list shows the new leads.
  const close = () => (done?.added ? window.location.assign('/admin/leads') : onClose());

  return (
    <Modal wide title="Add leads from Excel" onClose={close} footer={done ? <button className={btnPrimary} onClick={close}>Done</button> : <button className={btnPrimary} disabled={busy || !rows.length} onClick={add}>{busy ? 'Adding…' : `Add ${rows.length} leads`}</button>}>
      {done ? (
        <div className="text-sm text-gray-700"><p className="font-semibold text-[#0F7A4E]">{done.added} {done.added === 1 ? 'lead' : 'leads'} added.</p>{done.skipped.length > 0 && <p className="mt-2">{done.skipped.length} skipped because the number is already a lead: {done.skipped.slice(0, 20).join(', ')}{done.skipped.length > 20 && '…'}</p>}</div>
      ) : <>
        {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
        <p className="text-sm text-gray-600 mb-2">Keep the columns in this order in Excel or Google Sheets, then copy the rows and paste them here:</p>
        <p className="text-sm font-semibold text-[#07133B] mb-3">Name, Phone, Class, Course, City, Parent name, Notes</p>
        <textarea aria-label="Rows from Excel" rows={8} className={`${inputCls} font-mono text-xs`} value={sheet} onChange={(e) => setSheet(e.target.value)} />
        {rows.length > 0 && <p className="mt-2 text-xs text-gray-600">First row reads as: {rows[0].name || '?'}, phone {rows[0].phone || '–'}, class {rows[0].class || '–'}, course {rows[0].program || '–'}, city {rows[0].city || '–'}.</p>}
        <div className="mt-3 grid sm:grid-cols-2 gap-3">
          <label><span className={labelCls}>Where are these leads from?</span><select className={inputCls} value={source} onChange={(e) => setSource(e.target.value)}>{Object.entries(LEAD_SOURCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label><span className={labelCls}>Give them to</span><select className={inputCls} value={to} onChange={(e) => setTo(e.target.value)}><option value="">Nobody yet</option>{sharing && <option value="share">Share equally</option>}{team.map((n) => <option key={n}>{n}</option>)}</select></label>
        </div>
        <p className="mt-2 text-xs text-gray-500">Numbers that are already leads are skipped.</p>
      </>}
    </Modal>
  );
}
