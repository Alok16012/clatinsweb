'use client';
import { useState } from 'react';
import { btnPrimary, inputCls, labelCls } from '@/components/admin/AdminUI';
import AreaPicker from '@/components/admin/AreaPicker';
import Modal from '@/components/admin/Modal';
import type { CustomRole, Role } from '@/lib/access';
import { adminApi } from '@/lib/adminApi';

export type RoleDraft = Role & { id: number | null; /** The ready-made role being changed. */ replaces?: string };

/** Make or change a role. `people` is how many have it now. */
export default function RoleForm({ role, start, people, onClose, onSaved, onDelete }: { role: RoleDraft; start: Role[]; people: number; onClose: () => void; onSaved: (r: CustomRole) => void; onDelete?: () => Promise<void> }) {
  const [f, setF] = useState(role);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function run(fn: () => Promise<void>) {
    setBusy(true); setErr('');
    try { await fn(); } catch (e) { setErr((e as Error).message); setBusy(false); }
  }
  const url = f.id ? `/api/admin/crm/roles/${f.id}` : '/api/admin/crm/roles';
  return (
    <Modal wide title={f.id || f.replaces ? `Edit role: ${role.name}` : 'New role'} onClose={onClose} footer={<>
      {onDelete && <button disabled={busy} className="mr-auto text-sm font-semibold text-red-600 hover:underline" onClick={() => confirm(`Delete the role "${role.name}"?`) && run(onDelete)}>Delete role</button>}
      <button className={btnPrimary} disabled={busy} onClick={() => run(async () => onSaved((await adminApi<{ role: CustomRole }>(url, f.id ? 'PUT' : 'POST', f)).role))}>{busy ? 'Saving…' : 'Save role'}</button></>}>
      {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
      <div className="grid sm:grid-cols-2 gap-3 mb-4">
        <label><span className={labelCls}>Role name *</span><input className={inputCls} value={f.name} placeholder="Senior telecaller" onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label><span className={labelCls}>What this role does</span><input className={inputCls} value={f.about} placeholder="Calls leads and sees the leads report" onChange={(e) => setF({ ...f, about: e.target.value })} /></label>
        {!f.id && !f.replaces && <label className="sm:col-span-2"><span className={labelCls}>Start with the access of</span><select className={inputCls} defaultValue="" onChange={(e) => setF({ ...f, areas: start.find((r) => r.name === e.target.value)?.areas ?? [] })}><option value="">Nothing ticked</option>{start.map((r) => <option key={r.name}>{r.name}</option>)}</select></label>}
      </div>
      <h4 className="mb-2 text-sm font-bold text-[#07133B]">What can this role see? ({f.areas.length} ticked)</h4>
      <AreaPicker value={f.areas} onChange={(areas) => setF({ ...f, areas })} />
      {people > 0 && <p className="mt-4 rounded-xl bg-[#FDF0DC] px-4 py-3 text-sm text-[#7A3A0C]">{people} {people === 1 ? 'person has' : 'people have'} this role. The change applies to them at once.</p>}
    </Modal>
  );
}
