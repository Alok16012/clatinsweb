'use client';
import { useState } from 'react';
import { Badge, btnGhost, btnPrimary, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import AreaPicker from '@/components/admin/AreaPicker';
import { AREAS, readyRoles, roleOf, ROLES, type CustomRole } from '@/lib/access';
import RoleForm, { type RoleDraft } from './RoleForm';
import { BulkButton, useBulk } from '@/components/crm/Bulk';
import { adminApi } from '@/lib/adminApi';
import { fmtDate } from '@/lib/crm';
import PayFields from '@/components/crm/PayFields';
import { payLabel, teaches, type Member } from '@/lib/office';

type Draft = Omit<Member, 'id' | 'last_login'> & { id: number | null; password: string };
const blank: Draft = { id: null, name: '', phone: '', designation: '', joined: '', salary: 0, active: true, can_login: true, username: '', is_admin: false, areas: [], takes_leads: false, role_id: null, password: '', pay_mode: 'monthly', day_rate: 0, rate_online: 0, rate_offline: 0 };

const GONE = 'The login stops at once and the attendance record goes too. Salaries and advances already paid stay in Accounts, but an advance that is left is no longer tracked, and leads keep this name until you give them to someone else. This cannot be undone.';

/** Areas where new enquiries can be handed to this person. */
const opensLeads = (d: Pick<Draft, 'is_admin' | 'areas'>) => d.is_admin || d.areas.includes('leads') || d.areas.includes('my_leads');

function newPassword() {
  const letters = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  // Values past the last full round are skipped, so every letter is equally likely.
  while (out.length < 12) for (const n of crypto.getRandomValues(new Uint8Array(24))) if (n < 256 - (256 % letters.length) && out.length < 12) out += letters[n % letters.length];
  return out;
}

export default function TeamClient({ initial, myId, facultyIds, initialRoles, initialRemoved }: { initialRemoved: string[]; initial: Member[]; myId: number | null; /** Teachers on the website's Faculty page. */ facultyIds: number[]; initialRoles: CustomRole[] }) {
  const isTeacher = (d: Pick<Draft, 'id' | 'designation'>) => teaches(d.designation) || (d.id !== null && facultyIds.includes(d.id));
  const [roles, setRoles] = useState(initialRoles);
  const [roleForm, setRoleForm] = useState<RoleDraft | null>(null);
  const [removed, setRemoved] = useState(initialRemoved);
  const [roleErr, setRoleErr] = useState('');
  const ready = readyRoles(removed, roles), gone = ROLES.filter((x) => removed.includes(x.name) && !roles.some((c) => c.name.toLowerCase() === x.name.toLowerCase()));
  const allRoles: RoleDraft[] = [...ready.map((x) => ({ ...x, id: null, replaces: x.name })), ...roles];
  const havers = (x: RoleDraft) => members.filter((m) => (x.id ? m.role_id === x.id : !!x.replaces && !m.is_admin && m.areas.length > 0 && roleOf(m, roles, ready) === x.replaces));
  const [members, setMembers] = useState(initial);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [given, setGiven] = useState<{ name: string; username: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [reset, setReset] = useState<{ member: Member; password: string } | null>(null);
  const [custom, setCustom] = useState(false);
  const open = (d: Draft) => { setDraft(d); setErr(''); setCustom(d.can_login && d.areas.length > 0 && roleOf(d, roles, ready) === 'Custom'); };
  const set = (patch: Partial<Draft>) => setDraft((d) => d && { ...d, ...patch });

  /** Picking a job sets its access. The job title follows, unless it was typed by hand. */
  function pick(name: string) {
    if (!draft) return;
    const own = roles.find((r) => r.name === name), role = own ?? ready.find((r) => r.name === name), titled = !draft.designation || [...ROLES, ...roles].map((r) => r.name).concat('Admin').includes(draft.designation);
    setCustom(false);
    set({ is_admin: name === 'Admin', areas: role?.areas ?? [], role_id: own?.id ?? null, takes_leads: !!role?.areas.includes('my_leads'), ...(titled ? { designation: name } : {}) });
  }
  async function store(d: Draft | (Member & { password: string })) {
    const { member } = await adminApi<{ member: Member }>(d.id ? `/api/admin/crm/team/${d.id}` : '/api/admin/crm/team', d.id ? 'PUT' : 'POST', { ...d, pay_mode: isTeacher(d) ? d.pay_mode : 'monthly' });
    setMembers((l) => [...l.filter((m) => m.id !== member.id), member].sort((a, b) => a.name.localeCompare(b.name)));
    if (d.password && member.can_login) { setGiven({ name: member.name, username: member.username, password: d.password }); setCopied(false); }
  }
  async function save() {
    if (!draft) return;
    setBusy(true); setErr('');
    try { await store(draft); setDraft(null); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  async function saveReset() {
    if (!reset) return;
    setBusy(true); setErr('');
    try { await store({ ...reset.member, password: reset.password }); setReset(null); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  async function toggleLogin(m: Member) {
    if (m.can_login && !confirm(`Stop ${m.name}'s login? They are logged out at once. Their access is kept for when you allow it again.`)) return;
    setBusy(true);
    try { await store({ ...m, can_login: !m.can_login, password: '' }); } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  }
  async function remove(m: { id: number | null; name: string }) {
    if (!m.id || !confirm(`Delete ${m.name} for good?\n\n${GONE}`)) return;
    setBusy(true); setErr('');
    try { await adminApi(`/api/admin/crm/team/${m.id}`, 'DELETE'); setMembers((l) => l.filter((x) => x.id !== m.id)); setDraft(null); }
    catch (e) { if (draft) setErr((e as Error).message); else alert((e as Error).message); } finally { setBusy(false); }
  }
  async function deleteRole(x: RoleDraft) {
    await adminApi(x.id ? `/api/admin/crm/roles/${x.id}` : `/api/admin/crm/roles?name=${encodeURIComponent(x.replaces ?? '')}`, 'DELETE');
    if (x.id) setRoles((l) => l.filter((y) => y.id !== x.id)); else setRemoved((l) => [...l, x.name]);
    setRoleForm(null);
  }
  async function change(fn: () => Promise<unknown>) {
    setBusy(true); setRoleErr('');
    try { await fn(); } catch (e) { setRoleErr((e as Error).message); } finally { setBusy(false); }
  }
  const bulk = useBulk(members, (m) => (m.id === myId ? null : m.id), (m) => m.name);
  const login = (on: boolean) => bulk.each(on ? 'can log in again' : 'logins stopped', async (m) => { if (on && !(m.username && (m.is_admin || m.areas.length))) throw new Error('no login was set up'); await store({ ...m, can_login: on, password: '' }); }, 1);
  const access = (m: Member) => (m.is_admin ? 'Everything' : AREAS.filter((a) => m.areas.includes(a.value)).map((a) => a.label).join(', '));
  const loginText = given && `CLATians login\nPage: ${typeof window === 'undefined' ? '' : window.location.origin}/admin/login?team=1\nEmail: ${given.username}\nPassword: ${given.password}`;

  return (
    <>
      <div className="flex flex-wrap justify-end gap-2 mb-4"><button className={btnSecondary} onClick={() => setRoleForm({ id: null, name: '', about: '', areas: [] })}>+ New role</button><button className={btnPrimary} onClick={() => open(blank)}>+ Add user</button></div>
      {bulk.bar(<>
        <BulkButton onClick={() => login(true)}>Allow login</BulkButton>
        <BulkButton onClick={() => confirm(`Stop the login of ${bulk.names()}? They are logged out at once.`) && login(false)}>Stop login</BulkButton>
        <BulkButton danger onClick={() => confirm(`Delete ${bulk.names()} for good?\n\n${GONE}`) && bulk.each('deleted', async (m) => { await adminApi(`/api/admin/crm/team/${m.id}`, 'DELETE'); setMembers((l) => l.filter((x) => x.id !== m.id)); }, 1)}>Delete</BulkButton>
      </>)}
      <div className="bg-white rounded-2xl border border-[#E5E9F2] overflow-x-auto">
        <table className="w-full text-sm min-w-[980px]">
          <thead><tr className="text-left text-xs text-gray-500 border-b border-gray-100"><th className="pl-4 w-8">{bulk.allBox}</th>{['Name', 'Login email', 'Access', 'Last login', 'Login', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-gray-50">
            {members.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-gray-500">No users yet. Add the first one.</td></tr>}
            {members.map((m) => {
              const hasAccess = !!m.username && (m.is_admin || m.areas.length > 0);
              return (
                <tr key={m.id} className="hover:bg-gray-50/60 align-top">
                  <td className="pl-4 py-3">{bulk.box(m)}</td>
                  <td className="px-4 py-3"><div className="font-semibold text-gray-900">{m.name}{m.id === myId && <span className="font-normal text-gray-500"> (you)</span>}</div><div className="text-xs text-gray-500">{[m.designation, m.phone, payLabel(m)].filter(Boolean).join(' · ')}</div></td>
                  <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{m.username || <span className="text-gray-500">Not set</span>}</td>
                  <td className="px-4 py-3 max-w-[300px]">{hasAccess ? <><span className="font-semibold text-gray-900">{roleOf(m, roles, ready)}</span><div className="text-xs text-gray-500">{access(m)}</div>{m.takes_leads && <div className="text-xs font-semibold text-[#0F7A4E]">Gets new leads automatically</div>}</> : <span className="text-gray-500">Staff record only</span>}</td>
                  <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{m.last_login ? fmtDate(m.last_login) : hasAccess ? 'Never' : '—'}</td>
                  <td className="px-4 py-3"><Badge {...(!m.active ? { label: 'Left', color: '#6B7280', bg: '#F3F4F6' } : m.can_login ? { label: 'Active', color: '#0F7A4E', bg: '#CAF4DE' } : hasAccess ? { label: 'Stopped', color: '#B42318', bg: '#FEE4E2' } : { label: 'No login', color: '#6B7280', bg: '#F3F4F6' })} /></td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {m.active && m.can_login && <button className={btnGhost} onClick={() => { setErr(''); setReset({ member: m, password: newPassword() }); }}>New password</button>}
                    {m.active && hasAccess && m.id !== myId && <button className={btnGhost} disabled={busy} onClick={() => toggleLogin(m)}>{m.can_login ? 'Stop login' : 'Allow login'}</button>}
                    <button className={btnGhost} onClick={() => open({ ...m, password: '' })}>Edit</button>
                    {m.id !== myId && <button className={`${btnGhost} !text-red-600 hover:!bg-red-50`} disabled={busy} onClick={() => remove(m)}>Delete</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <details open className="mt-6 bg-white rounded-2xl border border-[#E5E9F2]">
        <summary className="px-5 py-3.5 font-bold text-[#07133B] cursor-pointer">Roles: who can see what</summary>
        {roleErr && <p role="alert" className="mx-5 mb-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{roleErr}</p>}
        <div className="overflow-x-auto border-t border-[#E5E9F2]">
          <table className="w-full text-xs min-w-[1180px]">
            <thead><tr className="text-gray-500"><th className="px-4 py-3 text-left font-semibold">Role</th>{AREAS.map((a) => <th key={a.value} className="px-2 py-3 font-semibold align-bottom">{a.label}</th>)}</tr></thead>
            <tbody className="divide-y divide-gray-50">
              {allRoles.map((r) => (
                <tr key={r.id ?? r.name}>
                  <td className="px-4 py-2.5 min-w-[240px]"><b className="text-sm text-gray-900">{r.name}</b><span className="block text-gray-500">{r.about}</span>
                    <span className="mt-1.5 flex gap-1.5"><button disabled={busy} aria-label={`Edit the role ${r.name}`} className="rounded-lg bg-[#E7EEFF] px-3 py-1.5 font-semibold text-[#0056D2] hover:bg-[#DCE6FF]" onClick={() => setRoleForm(r)}>Edit</button><button disabled={busy} aria-label={`Delete the role ${r.name}`} className="rounded-lg bg-red-50 px-3 py-1.5 font-semibold text-red-700 hover:bg-red-100" onClick={() => confirm(`Delete the role "${r.name}"?`) && change(() => deleteRole(r))}>Delete</button></span></td>
                  {AREAS.map((a) => <td key={a.value} className="text-center text-base text-[#0F7A4E]">{r.areas.includes(a.value) ? <span aria-label="Yes">✓</span> : <span className="text-gray-300" aria-label="No">–</span>}</td>)}
                </tr>
              ))}
              <tr><td className="px-4 py-2.5"><b className="text-sm text-gray-900">Admin</b></td><td colSpan={AREAS.length} className="px-2 text-gray-600">Everything, including users, passwords and billing settings</td></tr>
            </tbody>
          </table>
        </div>
        {gone.length > 0 && <p className="flex flex-wrap items-center gap-2 border-t border-[#E5E9F2] px-5 py-3 text-xs text-gray-600">Ready-made roles you removed or renamed: {gone.map((x) => <button key={x.name} disabled={busy} className="font-semibold text-[#0056D2] hover:underline" onClick={() => change(async () => { await adminApi('/api/admin/crm/roles', 'POST', { restore: x.name }); setRemoved((l) => l.filter((n) => n !== x.name)); })}>Bring back {x.name}</button>)}</p>}
      </details>

      {roleForm && <RoleForm key={roleForm.id ?? roleForm.replaces ?? 'new'} role={roleForm} start={[...ready, ...roles]} people={havers(roleForm).length} onClose={() => setRoleForm(null)}
        onDelete={roleForm.id || roleForm.replaces ? () => deleteRole(roleForm) : undefined}
        onSaved={(r) => {
          const ids = havers(roleForm).map((m) => m.id), opens = opensLeads({ is_admin: false, areas: r.areas });
          setMembers((l) => l.map((m) => (ids.includes(m.id) ? { ...m, areas: r.areas, role_id: r.id, takes_leads: m.takes_leads && opens } : m)));
          if (roleForm.replaces) setRemoved((l) => [...l, roleForm.replaces!]);
          setRoles((l) => [...l.filter((x) => x.id !== r.id), r].sort((a, b) => a.name.localeCompare(b.name))); setRoleForm(null);
        }} />}

      {reset && (
        <Modal title={`New password for ${reset.member.name}`} onClose={() => setReset(null)} footer={<button className={btnPrimary} disabled={busy} onClick={saveReset}>{busy ? 'Saving…' : 'Set password'}</button>}>
          {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
          <label htmlFor="reset-password" className={labelCls}>Password</label>
          <div className="flex gap-2"><input id="reset-password" autoComplete="off" className={inputCls} value={reset.password} onChange={(e) => setReset({ ...reset, password: e.target.value })} /><button type="button" className={btnSecondary} onClick={() => setReset({ ...reset, password: newPassword() })}>Create</button></div>
          <p className="mt-2 text-xs text-gray-500">The old password stops working and {reset.member.name} is logged out everywhere.</p>
        </Modal>
      )}

      {draft && (
        <Modal wide title={draft.id ? `Edit ${draft.name}` : 'Add user'} onClose={() => setDraft(null)}
          footer={<>{draft.id && draft.id !== myId && <button onClick={() => remove(draft)} disabled={busy} className="mr-auto text-sm font-semibold text-red-600 hover:underline">Delete</button>}<button className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button></>}>
          {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
          <div className="grid sm:grid-cols-2 gap-3">
            <label><span className={labelCls}>Name *</span><input className={inputCls} value={draft.name} onChange={(e) => set({ name: e.target.value })} /></label>
            <label><span className={labelCls}>Phone</span><input className={inputCls} value={draft.phone} onChange={(e) => set({ phone: e.target.value })} /></label>
          </div>

          <label className="mt-5 flex items-center gap-2 font-bold text-[#07133B]"><input type="checkbox" checked={draft.can_login} onChange={(e) => set({ can_login: e.target.checked })} /> Can log in</label>
          {draft.can_login && (
            <div className="mt-3 space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <label><span className={labelCls}>Email ID (for login) *</span><input className={inputCls} inputMode="email" autoComplete="off" autoCapitalize="none" spellCheck={false} value={draft.username} onChange={(e) => set({ username: e.target.value })} placeholder="neha@gmail.com" /></label>
                <div><label htmlFor="member-password" className={labelCls}>{draft.id && members.some((m) => m.id === draft.id && m.username) ? 'New password (leave empty to keep)' : 'Password *'}</label>
                  <div className="flex gap-2"><input id="member-password" className={inputCls} autoComplete="new-password" value={draft.password} onChange={(e) => set({ password: e.target.value })} placeholder="At least 8 characters" /><button type="button" className={btnSecondary} onClick={() => set({ password: newPassword() })}>Create</button></div></div>
              </div>
              <fieldset>
                <legend className={labelCls}>Role: what this person can open *</legend>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[...ready, ...roles, { name: 'Admin', about: 'Everything, including users and passwords' }, { name: 'Custom', about: 'Tick the sections yourself' }].map((r) => {
                    const on = r.name === 'Custom' ? custom : !custom && (draft.is_admin || draft.areas.length > 0) && roleOf(draft, roles, ready) === r.name;
                    return (
                      <label key={r.name} className={`rounded-xl border p-3 text-sm cursor-pointer ${on ? 'border-[#0056D2] bg-[#E7EEFF]' : 'border-[#E5E9F2] hover:border-[#B8D0FF]'}`}>
                        <span className="flex items-center gap-2 font-semibold text-gray-900"><input type="radio" name="role" checked={on} onChange={() => { if (r.name === 'Custom') { setCustom(true); set({ is_admin: false, role_id: null }); } else pick(r.name); }} />{r.name}</span>
                        <span className="mt-0.5 block text-xs text-gray-600">{r.about}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              {custom ? (
                <AreaPicker value={draft.areas} onChange={(areas) => set({ areas })} />
              ) : !draft.is_admin && draft.areas.length > 0 && (
                <ul className="rounded-xl bg-[#F7F9FB] border border-[#E5E9F2] px-4 py-3 text-sm space-y-1">{AREAS.filter((a) => draft.areas.includes(a.value)).map((a) => <li key={a.value}><b className="text-gray-900">{a.label}</b> <span className="text-xs text-gray-600">{a.hint}</span></li>)}</ul>
              )}
              {opensLeads(draft) && <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={draft.takes_leads} onChange={(e) => set({ takes_leads: e.target.checked })} /><span><b>Give new leads to this person automatically</b><span className="block text-xs text-gray-500">Leads from the website and lead forms are shared equally among everyone with this on.</span></span></label>}
            </div>
          )}

          <div className="mt-5 pt-4 border-t border-gray-100 grid sm:grid-cols-2 gap-3">
            <label><span className={labelCls}>Job title</span><input className={inputCls} value={draft.designation} onChange={(e) => set({ designation: e.target.value })} placeholder="Senior telecaller, English teacher…" /></label>
            <label><span className={labelCls}>Joining date</span><input type="date" className={inputCls} value={draft.joined} onChange={(e) => set({ joined: e.target.value })} /></label>
            <PayFields teacher={isTeacher(draft)} value={draft} onChange={(p) => set(p as Partial<Draft>)} />
            <label className="flex items-center gap-2 text-sm font-semibold sm:pt-5"><input type="checkbox" checked={draft.active} onChange={(e) => set({ active: e.target.checked })} /> Working here</label>
            {!isTeacher(draft) && <p className="sm:col-span-2 text-xs text-gray-500">Daily and per class salaries are for teachers. Write Teacher in the job title to choose one.</p>}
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
