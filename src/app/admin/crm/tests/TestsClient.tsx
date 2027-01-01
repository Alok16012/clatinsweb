'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { btnGhost, btnPrimary, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import ModeTabs, { ModeBadge } from '@/components/crm/ModeTabs';
import type { AppTest } from '@/lib/lmsStudents';
import { BulkButton, BulkPick, useBulk } from '@/components/crm/Bulk';
import { adminApi } from '@/lib/adminApi';
import { fmtDate, todayISO } from '@/lib/crm';
import { CLAT_SECTIONS, maxMarks, type Mode, type OfflineTest } from '@/lib/students';

type Row = OfflineTest & { taken: number; best: number | null; average: number | null };
type Draft = Pick<OfflineTest, 'name' | 'date' | 'batch_id' | 'sections'> & { id: number | null; taken: number };

export default function TestsClient({ tests, app, start, batches, admin }: { app: AppTest[]; start: Mode; tests: Row[]; batches: { id: number; name: string; active: boolean }[]; admin: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState(start);
  const rows = [...tests.map((t) => ({ online: false, date: t.date, t, a: undefined })), ...app.map((a) => ({ online: true, date: a.date, t: undefined, a }))]
    .filter((r) => mode === 'all' || r.online === (mode === 'online')).sort((x, y) => y.date.localeCompare(x.date));
  const bulk = useBulk(rows, (r) => r.t?.id ?? null, (r) => r.t?.name ?? '');
  const moveTests = (batch_id: number | null) => bulk.each('changed', ({ t }) => adminApi(`/api/admin/crm/tests/${t!.id}`, 'PUT', { name: t!.name, date: t!.date, sections: t!.sections, batch_id }));
  const [d, setD] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const open = (x: Draft) => { setErr(''); setD(x); };
  const set = (patch: Partial<Draft>) => setD((p) => p && { ...p, ...patch });

  async function save() {
    if (!d) return;
    setBusy(true); setErr('');
    try {
      const { test } = await adminApi<{ test: OfflineTest }>(d.id ? `/api/admin/crm/tests/${d.id}` : '/api/admin/crm/tests', d.id ? 'PUT' : 'POST', d);
      setD(null);
      if (d.id) router.refresh(); else router.push(`/admin/crm/tests/${test.id}`);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  async function remove() {
    if (!d?.id || !confirm(`Delete ${d.name}${d.taken ? ` and the marks of ${d.taken} students` : ''}? This cannot be undone.`)) return;
    setBusy(true); setErr('');
    try { await adminApi(`/api/admin/crm/tests/${d.id}`, 'DELETE'); setD(null); router.refresh(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3"><ModeTabs value={mode} onChange={setMode} counts={{ all: tests.length + app.length, offline: tests.length, online: app.length }} />
      <button className={btnPrimary} onClick={() => open({ id: null, taken: 0, name: '', date: todayISO(), batch_id: null, sections: [{ name: 'Marks', max: 100 }] })}>+ New offline test</button></div>
      {bulk.bar(<>
        <BulkPick label="Change batch" options={[{ value: '0', label: 'All batches' }, ...batches.filter((b) => b.active).map((b) => ({ value: String(b.id), label: b.name }))]} onPick={(v) => moveTests(Number(v) || null)} />
        <BulkButton danger onClick={() => { const n = bulk.chosen.reduce((s, r) => s + (r.t?.taken ?? 0), 0); if (confirm(`Delete ${bulk.names()}${n ? ` and ${n} students’ marks` : ''}? This cannot be undone.`)) bulk.each('deleted', ({ t }) => adminApi(`/api/admin/crm/tests/${t!.id}`, 'DELETE')); }}>Delete</BulkButton>
      </>)}
      <div className="bg-white rounded-2xl border border-[#E5E9F2] overflow-x-auto">
        <table className="w-full text-sm min-w-[720px]">
          <thead><tr className="text-left text-xs text-gray-500 border-b border-gray-100"><th className="pl-4 w-8">{bulk.allBox}</th>{['Test', 'Batch / course', 'Out of', 'Students', 'Highest', 'Average', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-gray-50">
            {rows.length === 0 && <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-500">No tests yet.</td></tr>}
            {rows.map((row) => { const { t, a } = row; return a ? (
              <tr key={a.id}>
                <td />
                <td className="px-4 py-3"><Link href={`/admin/crm/tests/app/${a.id}`} className="font-semibold text-gray-900 hover:text-[#0056D2]">{a.name}</Link><div className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">{fmtDate(a.date)}<ModeBadge online offline={false} /></div></td>
                <td className="px-4">{a.course || 'Everyone'}</td><td className="px-4">{a.max}</td><td className="px-4">{a.taken}</td><td className="px-4">{a.best ?? '—'}</td><td className="px-4">{a.average ?? '—'}</td>
                <td className="px-4 text-right"><Link className={btnGhost} href={`/admin/crm/tests/app/${a.id}`}>Results</Link></td>
              </tr>
            ) : (
              <tr key={t.id}>
                <td className="pl-4">{bulk.box(row)}</td>
                <td className="px-4 py-3"><Link href={`/admin/crm/tests/${t.id}`} className="font-semibold text-gray-900 hover:text-[#0056D2]">{t.name}</Link><div className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">{fmtDate(t.date)}<ModeBadge online={false} offline /></div></td>
                <td className="px-4">{batches.find((b) => b.id === t.batch_id)?.name ?? 'All batches'}</td><td className="px-4">{maxMarks(t)}</td><td className="px-4">{t.taken}</td><td className="px-4">{t.best ?? '—'}</td><td className="px-4">{t.average ?? '—'}</td>
                <td className="px-4 text-right whitespace-nowrap"><Link className={btnGhost} href={`/admin/crm/tests/${t.id}`}>Marks</Link><button className={btnGhost} onClick={() => open({ id: t.id, taken: t.taken, name: t.name, date: t.date, batch_id: t.batch_id, sections: t.sections })}>Edit</button></td>
              </tr>
            ); })}
          </tbody>
        </table>
      </div>
      {d && (
        <Modal title={d.id ? `Edit ${d.name}` : 'New test'} onClose={() => setD(null)} footer={<>{d.id && (admin || !d.taken) && <button className="mr-auto text-sm font-semibold text-red-600 hover:underline" disabled={busy} onClick={remove}>Delete</button>}<button className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Saving…' : d.id ? 'Save' : 'Save and enter marks'}</button></>}>
          {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="sm:col-span-2"><span className={labelCls}>Test name *</span><input className={inputCls} placeholder="Weekly mock 5" value={d.name} onChange={(e) => set({ name: e.target.value })} /></label>
            <label><span className={labelCls}>Date</span><input type="date" className={inputCls} value={d.date} onChange={(e) => set({ date: e.target.value })} /></label>
            <label><span className={labelCls}>Batch</span><select className={inputCls} value={d.batch_id ?? ''} onChange={(e) => set({ batch_id: Number(e.target.value) || null })}><option value="">All batches</option>{batches.filter((b) => b.active || b.id === d.batch_id).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
          </div>
          <fieldset disabled={d.taken > 0} className="mt-4"><legend className={labelCls}>Sections and maximum marks (total {maxMarks(d)})</legend>
            <div className="space-y-2">{d.sections.map((s, i) => { const change = (patch: Partial<typeof s>) => set({ sections: d.sections.map((x, j) => (j === i ? { ...x, ...patch } : x)) }); return (
              <div key={i} className="grid grid-cols-[1fr_90px_32px] gap-2"><input aria-label="Section" className={inputCls} value={s.name} onChange={(e) => change({ name: e.target.value })} /><input type="number" min={0} aria-label="Maximum marks" className={inputCls} value={s.max || ''} onChange={(e) => change({ max: Number(e.target.value) })} /><button type="button" aria-label="Remove section" disabled={d.sections.length === 1} className="text-xl text-gray-400 hover:text-red-600 disabled:opacity-30" onClick={() => set({ sections: d.sections.filter((_, j) => j !== i) })}>×</button></div>
            ); })}</div>
            {d.taken > 0 ? <p className="mt-2 text-xs text-gray-500">Marks are entered, so the sections are fixed.</p> : <div className="mt-3 flex gap-2"><button type="button" className={btnSecondary} onClick={() => set({ sections: CLAT_SECTIONS })}>Use CLAT pattern (120)</button><button type="button" className={btnGhost} onClick={() => set({ sections: [...d.sections, { name: '', max: 0 }] })}>+ Section</button></div>}
          </fieldset>
        </Modal>
      )}
    </div>
  );
}
