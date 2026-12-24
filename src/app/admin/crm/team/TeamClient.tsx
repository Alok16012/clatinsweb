'use client';
import { useState } from 'react';
import { Badge, btnGhost, btnPrimary, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import { AREAS, type Area } from '@/lib/access';
import { adminApi } from '@/lib/adminApi';
import { fmtDate, inr } from '@/lib/crm';
import type { Member } from '@/lib/office';

type Draft = Omit<Member, 'id' | 'last_login'> & { id: number | null; password: string };
const blank: Draft = { id: null, name: '', phone: '', designation: '', joined: '', salary: 0, active: true, can_login: false, username: '', is_admin: false, areas: [], password: '' };

/** Common jobs, so the right boxes get ticked in one click. */
const PRESETS: [string, Area[]][] = [['Counsellor', ['leads', 'students', 'billing']], ['Teacher', ['classes']], ['Accountant', ['billing', 'accounts']], ['Office manager', ['leads', 'students', 'classes', 'billing', 'accounts', 'attendance']], ['Content writer', ['website']], ['Academics', ['lms']]];

function newPassword() {
  const letters = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  // Values past the last full round are skipped, so every letter is equally likely.
  while (out.length < 12) for (const n of crypto.getRandomValues(new Uint8Array(24))) if (n < 256 - (256 % letters.length) && out.length < 12) out += letters[n % letters.length];
  return out;
}

export default function TeamClient({ initial, myId }: { initial: Member[]; myId: number | null }) {
  const [members, setMembers] = useState(initial);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [given, setGiven] = useState<{ name: string; username: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const open = (d: Draft) => { setDraft(d); setErr(''); };
  const set = (patch: Partial<Draft>) => setDraft((d) => d && { ...d, ...patch });

  async function save() {
    if (!draft) return;
    setBusy(true); setErr('');
    try {
      const { member } = await adminApi<{ member: Member }>(draft.id ? `/api/admin/crm/team/${draft.id}` : '/api/admin/crm/team', draft.id ? 'PUT' : 'POST', draft);
      setMembers((l) => [...l.filter((m) => m.id !== member.id), member].sort((a, b) => a.name.localeCompare(b.name)));
      if (draft.password && member.can_login) { setGiven({ name: member.name, username: member.username, password: draft.password }); setCopied(false); }
      setDraft(null);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  async function remove() {
    if (!draft?.id || !confirm(`Delete ${draft.name}? This cannot be undone.`)) return;
    setBusy(true); setErr('');
    try { await adminApi(`/api/admin/crm/team/${draft.id}`, 'DELETE'); setMembers((l) => l.filter((m) => m.id !== draft.id)); setDraft(null); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  const access = (m: Member) => (m.is_admin ? 'Everything' : AREAS.filter((a) => m.areas.includes(a.value)).map((a) => a.label).join(', '));
  const loginText = given && `CLATians login\nPage: ${typeof window === 'undefined' ? '' : window.location.origin}/admin/login?team=1\nLogin ID: ${given.username}\nPassword: ${given.password}`;

  return (
    <>
      <div className="flex justify-end mb-4"><button className={btnPrimary} onClick={() => open(blank)}>+ Add team member</button></div>
      <div className="bg-white rounded-2xl border border-[#E5E9F2] overflow-x-auto">
        <table className="w-full text-sm min-w-[820px]">
          <thead><tr className="text-left text-xs text-gray-500 border-b border-gray-100">{['Name', 'Login ID', 'Can open', 'Salary', 'Last login', 'Status', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-gray-50">
            {members.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-gray-500">No team members yet. Add the first one.</td></tr>}
            {members.map((m) => (
              <tr key={m.id} className="hover:bg-gray-50/60">
                <td className="px-4 py-3"><div className="font-semibold text-gray-900">{m.name}{m.id === myId && <span className="font-normal text-gray-500"> (you)</span>}</div><div className="text-xs text-gray-500">{[m.designation, m.phone].filter(Boolean).join(' · ')}</div></td>
                <td className="px-4 py-3 text-gray-700">{m.can_login ? m.username : <span className="text-gray-400">No login</span>}</td>
                <td className="px-4 py-3 text-xs text-gray-600 max-w-[260px]">{m.can_login ? access(m) : '—'}</td>
                <td className="px-4 py-3 whitespace-nowrap">{m.salary ? inr(m.salary) : '—'}</td>
                <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{m.can_login ? (m.last_login ? fmtDate(m.last_login) : 'Never') : '—'}</td>
                <td className="px-4 py-3"><Badge {...(m.active ? { label: 'Working here', color: '#0F7A4E', bg: '#CAF4DE' } : { label: 'Left', color: '#6B7280', bg: '#F3F4F6' })} /></td>
                <td className="px-4 py-3 text-right"><button className={btnGhost} onClick={() => open({ ...m, password: '' })}>Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {draft && (
        <Modal wide title={draft.id ? `Edit ${draft.name}` : 'Add team member'} onClose={() => setDraft(null)}
          footer={<>{draft.id && draft.id !== myId && <button onClick={remove} disabled={busy} className="mr-auto text-sm font-semibold text-red-600 hover:underline">Delete</button>}<button className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button></>}>
          {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
          <div className="grid sm:grid-cols-2 gap-3">
            <label><span className={labelCls}>Name *</span><input className={inputCls} value={draft.name} onChange={(e) => set({ name: e.target.value })} /></label>
            <label><span className={labelCls}>Phone</span><input className={inputCls} value={draft.phone} onChange={(e) => set({ phone: e.target.value })} /></label>
            <label><span className={labelCls}>Role</span><input className={inputCls} value={draft.designation} onChange={(e) => set({ designation: e.target.value })} placeholder="Counsellor, teacher, office staff…" /></label>
            <label><span className={labelCls}>Joining date</span><input type="date" className={inputCls} value={draft.joined} onChange={(e) => set({ joined: e.target.value })} /></label>
            <label><span className={labelCls}>Monthly salary (₹)</span><input type="number" min={0} className={inputCls} value={draft.salary || ''} onChange={(e) => set({ salary: Number(e.target.value) })} /></label>
            <label className="flex items-center gap-2 text-sm font-semibold sm:pt-5"><input type="checkbox" checked={draft.active} onChange={(e) => set({ active: e.target.checked })} /> Working here</label>
          </div>

          <div className="mt-5 pt-4 border-t border-gray-100">
            <label className="flex items-center gap-2 font-bold text-[#07133B]"><input type="checkbox" checked={draft.can_login} onChange={(e) => set({ can_login: e.target.checked })} /> Can log in to the admin panel</label>
            {draft.can_login && (
              <div className="mt-3 space-y-4">
                <div className="grid sm:grid-cols-2 gap-3">
                  <label><span className={labelCls}>Login ID *</span><input className={inputCls} autoComplete="off" autoCapitalize="none" value={draft.username} onChange={(e) => set({ username: e.target.value })} placeholder="e.g. neha" /></label>
                  <div><label htmlFor="member-password" className={labelCls}>{draft.id && initialHasLogin(members, draft.id) ? 'New password (leave empty to keep)' : 'Password *'}</label>
                    <div className="flex gap-2"><input id="member-password" className={inputCls} autoComplete="new-password" value={draft.password} onChange={(e) => set({ password: e.target.value })} placeholder="At least 8 characters" /><button type="button" className={btnSecondary} onClick={() => set({ password: newPassword() })}>Create</button></div></div>
                </div>
                <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={draft.is_admin} onChange={(e) => set({ is_admin: e.target.checked })} /><span><b>Full access</b><span className="block text-xs text-gray-500">Everything, including this page. Give it only to people you trust like yourself.</span></span></label>
                {!draft.is_admin && (
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-2"><span className="text-xs font-semibold text-gray-600">Quick pick:</span>{PRESETS.map(([name, areas]) => <button key={name} type="button" className={btnGhost} style={{ border: '1px solid #E5E9F2' }} onClick={() => set({ areas })}>{name}</button>)}</div>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {AREAS.map((a) => (
                        <label key={a.value} className="flex items-start gap-2 rounded-xl border border-[#E5E9F2] p-3 text-sm cursor-pointer"><input type="checkbox" className="mt-1" checked={draft.areas.includes(a.value)} onChange={(e) => set({ areas: e.target.checked ? [...draft.areas, a.value] : draft.areas.filter((x) => x !== a.value) })} />
                          <span><b className="text-gray-900">{a.label}</b><span className="block text-xs text-gray-500">{a.hint}</span></span></label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </Modal>
      )}

      {given && (
        <Modal title={`Login for ${given.name}`} onClose={() => setGiven(null)} footer={<button className={btnPrimary} onClick={() => navigator.clipboard.writeText(loginText ?? '').then(() => setCopied(true))}>{copied ? 'Copied' : 'Copy'}</button>}>
          <p className="text-sm text-gray-600 mb-3">Send this to {given.name}. The password is not shown again.</p>
          <pre className="rounded-xl bg-[#F7F9FB] border border-[#E5E9F2] p-4 text-sm whitespace-pre-wrap break-all">{loginText}</pre>
        </Modal>
      )}
    </>
  );
}

/** Someone who already logs in keeps their password unless a new one is typed. */
const initialHasLogin = (members: Member[], id: number) => !!members.find((m) => m.id === id)?.can_login;
