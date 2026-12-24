'use client';
import { useState } from 'react';
import { btnGhost, inputCls, Panel } from '@/components/admin/AdminUI';
import { adminApi } from '@/lib/adminApi';
import { fmtDate, todayISO } from '@/lib/crm';
import { DOCUMENTS, KIT_ITEMS, type Student } from '@/lib/students';

/** Papers received from the student, and books and other things given to them. Saves on every tick. */
export default function Checklist({ student }: { student: Student }) {
  const [docs, setDocs] = useState(student.documents);
  const [kit, setKit] = useState(student.kit);
  const [other, setOther] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function save(patch: Partial<Pick<Student, 'documents' | 'kit'>>) {
    setBusy(true); setErr('');
    try { const { student: s } = await adminApi<{ student: Student }>(`/api/admin/crm/students/${student.id}`, 'PATCH', patch); setDocs(s.documents); setKit(s.kit); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  const give = (item: string) => save({ kit: kit.some((k) => k.item === item) ? kit.filter((k) => k.item !== item) : [...kit, { item, date: todayISO() }] });
  const addOther = () => { const item = other.trim(); if (item && !kit.some((k) => k.item === item)) save({ kit: [...kit, { item, date: todayISO() }] }); setOther(''); };
  return (
    <Panel title="Papers and study material">
      <fieldset disabled={busy} className="p-5 space-y-4 text-sm">
        {err && <p role="alert" className="text-red-600">{err}</p>}
        <div><div className="text-xs font-semibold text-gray-500 mb-2">Papers received</div>
          <div className="grid sm:grid-cols-2 gap-2">{DOCUMENTS.map((d) => <label key={d} className="flex items-center gap-2"><input type="checkbox" checked={docs.includes(d)} onChange={() => save({ documents: docs.includes(d) ? docs.filter((x) => x !== d) : [...docs, d] })} /> {d}</label>)}</div></div>
        <div><div className="text-xs font-semibold text-gray-500 mb-2">Given to the student</div>
          <div className="grid sm:grid-cols-2 gap-2">{[...new Set([...KIT_ITEMS, ...kit.map((k) => k.item)])].map((item) => { const k = kit.find((x) => x.item === item); return <label key={item} className="flex items-center gap-2"><input type="checkbox" checked={!!k} onChange={() => give(item)} /> <span>{item}{k && <span className="text-xs text-gray-500"> · {fmtDate(k.date)}</span>}</span></label>; })}</div>
          <div className="mt-3 flex gap-2"><input aria-label="Other item" placeholder="Something else, e.g. Module 2" className={inputCls} value={other} onChange={(e) => setOther(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addOther(); } }} /><button type="button" className={btnGhost} onClick={addOther}>Add</button></div></div>
      </fieldset>
    </Panel>
  );
}
