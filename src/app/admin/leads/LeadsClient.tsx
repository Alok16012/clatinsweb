'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { adminApi } from '@/lib/adminApi';
import { downloadCsv } from '@/lib/csv';
import { CALL_RESULTS, fmtDate, followUpDue, isClosedLead, LEAD_CLASSES, LEAD_MODES, LEAD_SOURCES, LEAD_STATUSES, LOST_REASONS, PAYMENT_MODES, statusMeta, todayISO, waLink, type LeadDetails, type CrmLead, type Invoice, type Quotation } from '@/lib/crm';
import LeadTimeline from './LeadTimeline';
import ImportLeads from './ImportLeads';
import Modal from '@/components/admin/Modal';
import { btnGhost, btnPrimary, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';

const MANUAL_SOURCES = ['walk-in', 'phone', 'whatsapp', 'referral', 'social', 'school-visit', 'banner', 'justdial', 'meta-ads', 'google-ads'];
const blankLead = { name: '', phone: '', email: '', city: '', program: '', exam: 'CLAT', source: 'walk-in', status: 'new', notes: '', follow_up: '', message: '', assigned_to: '', details: {} as LeadDetails, allow_duplicate: false };
const ADDED = [{ value: 'any', label: 'Added any time', from: 0 }, { value: 'today', label: 'Added today', from: 0 }, { value: 'week', label: 'Added in last 7 days', from: -6 }, { value: 'month', label: 'Added in last 30 days', from: -29 }];
/** The date in India, as the times are stored in UTC. */
const dayOf = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

/** `all` is false for telecallers, who only have their own leads. `sharing`: someone is set to receive new leads. */
type Access = { lmsStudentsHref: string; billing: boolean; admission: boolean; team: string[]; all: boolean; sharing: boolean; batches: string[] };

export default function LeadsClient({ initialLeads, invoices, quotations, lmsStudentsHref, billing, admission, team, all, sharing, batches, me }: Access & { initialLeads: CrmLead[]; invoices: Invoice[]; quotations: Quotation[]; me: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [leads, setLeads] = useState(initialLeads);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<string>(params.get('view') === 'followups' ? 'followups' : params.get('status') || 'all');
  const [source, setSource] = useState('all');
  const [person, setPerson] = useState('all');
  const [editing, setEditing] = useState<CrmLead | null>(() => initialLeads.find((l) => l.id === Number(params.get('lead'))) ?? null);
  const [adding, setAdding] = useState(params.get('add') === '1');
  const [added, setAdded] = useState('any');
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [giveTo, setGiveTo] = useState('');
  const [importing, setImporting] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const today = todayISO();

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: leads.length, followups: 0 };
    for (const l of leads) {
      c[l.status] = (c[l.status] ?? 0) + 1;
      if (followUpDue(l, today)) c.followups++;
    }
    return c;
  }, [leads, today]);

  const sources = useMemo(() => Array.from(new Set(leads.map((l) => l.source))).filter(Boolean), [leads]);

  const people = useMemo(() => Array.from(new Set([...(me ? [me] : []), ...leads.map((l) => l.assigned_to)])).filter(Boolean), [leads, me]);

  const shown = leads.filter((l) => {
    if (tab === 'followups') { if (!followUpDue(l, today)) return false; }
    else if (tab !== 'all' && l.status !== tab) return false;
    if (source !== 'all' && l.source !== source) return false;
    if (person !== 'all' && l.assigned_to !== (person === 'none' ? '' : person.slice(1))) return false;
    if (added !== 'any' && (!l.created_at || dayOf(l.created_at) < todayISO(ADDED.find((a) => a.value === added)?.from))) return false;
    if (q) {
      const s = q.toLowerCase();
      if (![l.name, l.phone, l.email, l.program, l.city, l.notes, l.assigned_to, l.details.guardian_name, l.details.guardian_phone, l.details.school].some((v) => v?.toLowerCase().includes(s))) return false;
    }
    return true;
  });

  const chosen = shown.filter((l) => picked.has(l.id));

  async function give() {
    setBusy(true); setNote('');
    try {
      const { leads: changed } = await adminApi<{ leads: CrmLead[] }>('/api/admin/crm/leads/assign', 'POST', { ids: chosen.map((l) => l.id), to: giveTo === 'none' ? '' : giveTo });
      const byId = new Map(changed.map((l) => [l.id, l]));
      setLeads((prev) => prev.map((l) => byId.get(l.id) ?? l)); setPicked(new Set());
      const each = new Map<string, number>(); for (const l of changed) each.set(l.assigned_to || 'nobody', (each.get(l.assigned_to || 'nobody') ?? 0) + 1);
      setNote(`Given: ${[...each].map(([n, c]) => `${n} ${c}`).join(', ')}`);
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  }

  function upsert(l: CrmLead) {
    setLeads((prev) => (prev.some((x) => x.id === l.id) ? prev.map((x) => (x.id === l.id ? l : x)) : [l, ...prev]));
  }

  async function quickStatus(l: CrmLead, status: string) {
    // An admission needs its batch and fee, so the lead opens to ask for them.
    if (status === 'converted') { setErr(''); setEditing({ ...l, status }); return; }
    upsert({ ...l, status });
    try { upsert((await adminApi<{ lead: CrmLead }>(`/api/admin/leads/${l.id}`, 'PATCH', { status })).lead); }
    catch (e) { upsert(l); alert((e as Error).message); }
  }

  async function save(l: CrmLead | typeof blankLead, isNew: boolean) {
    setBusy(true); setErr('');
    try {
      const res = isNew
        ? await adminApi<{ lead: CrmLead }>('/api/admin/crm/leads', 'POST', l)
        : await adminApi<{ lead: CrmLead }>(`/api/admin/leads/${(l as CrmLead).id}`, 'PATCH', l);
      upsert(res.lead); setEditing(null); setAdding(false);
      router.replace('/admin/leads', { scroll: false });
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  async function remove(l: CrmLead) {
    if (!confirm(`Delete lead "${l.name}"? This cannot be undone.`)) return;
    try { await adminApi(`/api/admin/leads/${l.id}`, 'DELETE'); setLeads((p) => p.filter((x) => x.id !== l.id)); setEditing(null); }
    catch (e) { alert((e as Error).message); }
  }

  function exportCsv() {
    downloadCsv(`clatians-leads-${today}`, ['ID', 'Date', 'Name', 'Phone', 'Email', 'City', 'Program', 'Exam', 'Source', 'Stage', 'Assigned to', 'Follow-up', 'Class', 'School', 'Mode', 'Parent', 'Parent phone', 'Reason', 'Notes', 'Message', 'Form answers'],
      shown.map((l) => [l.id, fmtDate(l.created_at), l.name, l.phone, l.email, l.city, l.program, l.exam, LEAD_SOURCES[l.source] ?? l.source, statusMeta(LEAD_STATUSES, l.status).label, l.assigned_to, l.follow_up, l.details.class, l.details.school, l.details.mode, l.details.guardian_name, l.details.guardian_phone, l.details.lost_reason, l.notes, l.message, Object.entries(l.details.answers ?? {}).map(([k, v]) => `${k}: ${v}`).join(' | ')]));
  }

  const tabs = [{ value: 'all', label: 'All', hint: '' }, { value: 'followups', label: 'Follow-ups due', hint: 'Call these people today' }, ...LEAD_STATUSES];

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-1 text-[#0056D2]">CRM</p>
          <h1 className="text-2xl font-bold" style={{ color: '#1043E9' }}>{all ? 'Leads' : 'My leads'}</h1>
          <p className="text-sm text-gray-500 mt-1">{all ? 'Every enquiry, from first call to admission.' : 'The leads given to you. Call, note what they said, set the next follow-up.'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {all && <Link href="/admin/crm/lead-forms" className={btnSecondary}>Lead forms</Link>}
          {all && <button onClick={() => setImporting(true)} className={btnSecondary}>Add from Excel</button>}
          {all && <button onClick={exportCsv} className={btnSecondary}>Export CSV</button>}
          <button onClick={() => { setAdding(true); setErr(''); }} className={btnPrimary}>+ Add lead</button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-1.5 overflow-x-auto sm:flex-wrap pb-2 mb-1">
        {tabs.map((t) => {
          const on = tab === t.value;
          return (
            <button key={t.value} title={t.hint} onClick={() => setTab(t.value)}
              className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition"
              style={on ? { background: '#0056D2', color: 'white' } : { background: 'white', color: '#374151', border: '1px solid #E5E7EB' }}>
              {t.label} <span className="opacity-70">({counts[t.value] ?? 0})</span>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-gray-500 mb-3">{tabs.find((t) => t.value === tab)?.hint}</p>
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, email, notes…" className={`${inputCls} sm:max-w-sm`} />
        <select value={source} onChange={(e) => setSource(e.target.value)} className={`${inputCls} sm:max-w-[200px]`}>
          <option value="all">All sources</option>
          {sources.map((s) => <option key={s} value={s}>{LEAD_SOURCES[s] ?? s}</option>)}
        </select>
        <select value={added} onChange={(e) => setAdded(e.target.value)} aria-label="When added" className={`${inputCls} sm:max-w-[200px]`}>{ADDED.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}</select>
        {all && <select value={person} onChange={(e) => setPerson(e.target.value)} aria-label="Assigned to" className={`${inputCls} sm:max-w-[200px]`}>
          <option value="all">Assigned to anyone</option>
          <option value="none">Not assigned</option>
          {people.map((p) => <option key={p} value={`=${p}`}>{p === me ? `Me (${p})` : p}</option>)}
        </select>}
      </div>
      {note && <p role="status" className="mb-3 text-sm font-semibold text-[#0F7A4E]">{note}</p>}
      {all && chosen.length > 0 && (
        <div className="sticky top-0 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#B8D0FF] bg-[#E7EEFF] px-4 py-2.5">
          <b className="text-sm text-[#07133B]">{chosen.length} selected</b>
          <select aria-label="Give to" value={giveTo} onChange={(e) => setGiveTo(e.target.value)} className={`${inputCls} !w-auto`}>
            <option value="">Give to…</option>
            {sharing && <option value="share">Share equally</option>}
            {team.map((n) => <option key={n} value={n}>{n}</option>)}
            <option value="none">Nobody (remove)</option>
          </select>
          <button className={btnPrimary} disabled={busy || !giveTo} onClick={give}>{busy ? 'Saving…' : 'Give'}</button>
          <button className={btnGhost} onClick={() => setPicked(new Set())}>Clear</button>
          {team.length === 0 && <Link href="/admin/crm/team" className="text-sm font-semibold text-[#0056D2]">Add a telecaller first →</Link>}
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-x-auto">
        <table className="w-full text-sm min-w-[860px]">
          <thead>
            <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
              {all && <th className="pl-4 py-3 w-8"><input type="checkbox" aria-label="Select all shown" checked={shown.length > 0 && chosen.length === shown.length} onChange={(e) => setPicked(new Set(e.target.checked ? shown.map((l) => l.id) : []))} /></th>}
              <th className="px-4 py-3 font-semibold">Lead</th>
              <th className="px-4 py-3 font-semibold">Interested in</th>
              <th className="px-4 py-3 font-semibold">Source</th>
              <th className="px-4 py-3 font-semibold">Stage</th>
              <th className="px-4 py-3 font-semibold">Follow-up</th>
              <th className="px-4 py-3 font-semibold">Added</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {shown.length === 0 && <tr><td colSpan={all ? 8 : 7} className="px-4 py-10 text-center text-gray-500">{leads.length ? 'No leads match.' : all ? 'No leads yet.' : 'No leads have been given to you yet.'}</td></tr>}
            {shown.map((l) => {
              const st = statusMeta(LEAD_STATUSES, l.status);
              const due = followUpDue(l, today);
              return (
                <tr key={l.id} className="hover:bg-gray-50/60">
                  {all && <td className="pl-4 py-3"><input type="checkbox" aria-label={`Select ${l.name}`} checked={picked.has(l.id)} onChange={(e) => setPicked((p) => { const n = new Set(p); if (e.target.checked) n.add(l.id); else n.delete(l.id); return n; })} /></td>}
                  <td className="px-4 py-3">
                    <button onClick={() => setEditing(l)} className="font-semibold text-gray-900 hover:text-[#0056D2] text-left">{l.name}</button>
                    <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                      <a href={`tel:${l.phone}`} className="hover:text-[#0056D2]">{l.phone}</a>
                      {l.phone ? <a href={waLink(l.phone)} target="_blank" rel="noopener noreferrer" className="text-[#0F7A4E] font-semibold">WhatsApp</a> : l.email}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{l.program || '—'}{l.exam ? <span className="text-gray-400"> · {l.exam}</span> : null}{(l.details.class || l.city) && <div className="text-xs text-gray-500">{[l.details.class, l.city].filter(Boolean).join(' · ')}</div>}</td>
                  <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">{LEAD_SOURCES[l.source] ?? l.source}</td>
                  <td className="px-4 py-3">
                    <select value={l.status} onChange={(e) => quickStatus(l, e.target.value)} aria-label={`Stage of ${l.name}`}
                      className="text-xs font-semibold rounded-full px-2.5 py-1 border-0 cursor-pointer focus:ring-2 focus:ring-[#B8D0FF]"
                      style={{ color: st.color, background: st.bg }}>
                      {LEAD_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: due ? '#B42318' : '#4B5563', fontWeight: due ? 600 : 400 }}>{l.follow_up ? fmtDate(l.follow_up) : '—'}{all && l.assigned_to && <div className="font-normal text-gray-500">{l.assigned_to}</div>}</td>
                  <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{fmtDate(l.created_at)}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button onClick={() => setEditing(l)} className={btnGhost}>Open</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-400 mt-2">{shown.length} of {leads.length} leads</p>

      {(adding || editing) && (
        <LeadModal
          key={`${editing?.id ?? 'new'}${editing?.status === 'converted'}`}
          lead={editing}
          busy={busy}
          error={err}
          onClose={() => { setEditing(null); setAdding(false); setErr(''); router.replace('/admin/leads', { scroll: false }); }}
          onSave={(l) => save(l, !editing)}
          onDelete={editing && all ? () => remove(editing) : undefined}
          onChange={upsert}
          all={all} sharing={sharing} batches={batches}
          lmsStudentsHref={lmsStudentsHref}
          billing={billing}
          admission={admission}
          team={team}
          invoices={invoices.filter((i) => i.lead_id === editing?.id)}
          quotations={quotations.filter((q) => q.lead_id === editing?.id)}
        />
      )}
      {importing && <ImportLeads team={team} sharing={sharing} onClose={() => setImporting(false)} />}
    </div>
  );
}

function LeadModal({ lead, busy, error, onClose, onSave, onDelete, onChange, lmsStudentsHref, billing, admission, team, all, sharing, batches, invoices, quotations }: Access & {
  invoices: Invoice[]; quotations: Quotation[];
  lead: CrmLead | null; busy: boolean; error: string; onClose: () => void;
  onSave: (l: CrmLead | typeof blankLead) => void; onDelete?: () => void; onChange: (l: CrmLead) => void;
}) {
  const [f, setF] = useState<CrmLead | typeof blankLead>(lead ?? blankLead);
  const set = (k: string, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));
  const setD = (k: keyof LeadDetails, v: string) => setF((p) => ({ ...p, details: { ...p.details, [k]: v } }));
  const isNew = !lead;
  const [calls, setCalls] = useState(0);
  const [calling, setCalling] = useState('');
  const [callErr, setCallErr] = useState('');
  const answers = Object.entries(f.details.answers ?? {});

  /** Saves the call at once; anything typed in the form stays as it is. */
  async function logCall(result: string) {
    if (!lead) return;
    setCalling(result); setCallErr('');
    try {
      const { lead: saved } = await adminApi<{ lead: CrmLead }>(`/api/admin/leads/${lead.id}`, 'PATCH', { call: result });
      onChange(saved); set('status', saved.status); setCalls((n) => n + 1);
    } catch (e) { setCallErr((e as Error).message); } finally { setCalling(''); }
  }

  return (
    <Modal
      title={isNew ? 'Add lead (walk-in / call)' : `Lead · ${lead.name}`}
      onClose={onClose}
      wide
      footer={<>
        {onDelete && <button onClick={onDelete} className="mr-auto text-sm font-semibold text-red-600 hover:underline">Delete</button>}
        {!isNew && billing && <Link href={`/admin/crm/invoices/new?lead=${lead.id}`} className={btnSecondary}>Create invoice</Link>}
        {!isNew && billing && <Link href={`/admin/crm/quotations/new?lead=${lead.id}`} className={btnSecondary}>Create quotation</Link>}
        {!isNew && admission && <Link href={`/admin/crm/students?lead=${lead.id}`} className={btnSecondary}>{lead.status === 'converted' ? 'Open in Students' : 'Take admission'}</Link>}
        {!isNew && lmsStudentsHref && <a href={lmsStudentsHref} target="_blank" rel="noopener noreferrer" className={btnSecondary} title="Create the student account in the LMS, then mark this lead Admission done">Enroll in LMS ↗</a>}
        <button onClick={() => onSave(all ? f : { ...f, assigned_to: lead?.assigned_to ?? '' })} disabled={busy} className={btnPrimary}>{busy ? 'Saving…' : isNew ? 'Add lead' : 'Save changes'}</button>
      </>}
    >
      {error && <p role="alert" className="mb-3 text-sm text-red-600">{error}</p>}
      {isNew && all && error.includes('already a lead') && <label className="mb-3 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" onChange={(e) => set('allow_duplicate', e.target.checked)} /> Add anyway</label>}
      {lead && (
        <div className="mb-4 rounded-xl bg-[#F7F9FB] border border-[#E5E9F2] p-3">
          <div className="flex flex-wrap items-center gap-2 mb-2">{lead.phone ? <><a href={`tel:${lead.phone}`} className={btnPrimary}>Call {lead.phone}</a><a href={waLink(lead.phone)} target="_blank" rel="noopener noreferrer" className={btnSecondary}>WhatsApp</a></> : <><a href={`mailto:${lead.email}`} className={btnPrimary}>Email {lead.email}</a><span className="text-xs text-gray-600">No phone number was given in the app.</span></>}</div>
          <div className="flex flex-wrap items-center gap-1.5"><span className="text-xs font-semibold text-gray-600">After the call:</span>{CALL_RESULTS.map((c) => <button key={c.value} type="button" disabled={!!calling} onClick={() => logCall(c.value)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-[#E5E9F2] text-gray-700 hover:border-[#0056D2] disabled:opacity-60">{calling === c.value ? 'Saving…' : c.value}</button>)}</div>
          {callErr && <p role="alert" className="mt-2 text-sm text-red-600">{callErr}</p>}
        </div>
      )}
      <div className="grid sm:grid-cols-2 gap-3">
        <div><label className={labelCls}>Name *</label><input className={inputCls} value={f.name} onChange={(e) => set('name', e.target.value)} /></div>
        <div><label className={labelCls}>Phone *</label><input className={inputCls} value={f.phone} onChange={(e) => set('phone', e.target.value)} /></div>
        <div>
          <label className={labelCls}>Stage</label>
          <select className={inputCls} value={f.status} onChange={(e) => set('status', e.target.value)}>
            {LEAD_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <p className="mt-1 text-xs text-gray-500">{LEAD_STATUSES.find((s) => s.value === f.status)?.hint}</p>
        </div>
        {['not_interested', 'lost'].includes(f.status) && <Pick label="Why?" value={f.details.lost_reason} options={LOST_REASONS} onChange={(v) => setD('lost_reason', v)} />}
        {f.status === 'converted' && !isNew && (
          <div className="sm:col-span-2 grid sm:grid-cols-2 gap-3 rounded-xl border border-[#CAF4DE] bg-[#F4FCF7] p-3">
            <p className="sm:col-span-2 text-sm text-gray-700"><b className="text-[#0F7A4E]">Admission.</b> Save, and the student goes to the Students section for the office to verify.</p>
            <Pick label="Batch" value={f.details.batch} options={batches} onChange={(v) => setD('batch', v)} />
            <div><label className={labelCls}>Fee agreed (₹)</label><input type="number" min={0} className={inputCls} value={f.details.fee_agreed ?? ''} onChange={(e) => setD('fee_agreed', e.target.value)} /></div>
            <div><label className={labelCls}>Paid now (₹)</label><input type="number" min={0} className={inputCls} value={f.details.fee_paid ?? ''} onChange={(e) => setD('fee_paid', e.target.value)} /></div>
            <Pick label="Paid by" value={f.details.pay_mode} options={PAYMENT_MODES} onChange={(v) => setD('pay_mode', v)} />
            <div className="sm:col-span-2"><label className={labelCls}>UPI / receipt reference</label><input className={inputCls} value={f.details.pay_ref ?? ''} onChange={(e) => setD('pay_ref', e.target.value)} /></div>
          </div>
        )}
        {!isClosedLead(f.status) && <div><label className={labelCls}>Next follow-up</label><input type="date" className={inputCls} value={f.follow_up} onChange={(e) => set('follow_up', e.target.value)} />
          <div className="mt-1 flex gap-1">{[['Today', 0], ['Tomorrow', 1], ['3 days', 3], ['1 week', 7]].map(([label, n]) => <button key={label} type="button" className={btnGhost} onClick={() => set('follow_up', todayISO(Number(n)))}>{label}</button>)}</div></div>}
        {all && <div><label className={labelCls}>Assigned to</label><select className={inputCls} value={f.assigned_to} onChange={(e) => set('assigned_to', e.target.value)}>
          <option value="">Nobody</option>{isNew && sharing && <option value="share">Share equally</option>}
          {Array.from(new Set([...(f.assigned_to && f.assigned_to !== 'share' ? [f.assigned_to] : []), ...team])).map((n) => <option key={n} value={n}>{n}</option>)}</select></div>}
        <div className="sm:col-span-2"><label className={labelCls}>Notes (call summary, fee discussed…)</label><textarea rows={3} className={inputCls} value={f.notes} onChange={(e) => set('notes', e.target.value)} /></div>
        <div><label className={labelCls}>Parent name</label><input className={inputCls} value={f.details.guardian_name ?? ''} onChange={(e) => setD('guardian_name', e.target.value)} /></div>
        <div><label className={labelCls}>Parent phone</label><input className={inputCls} value={f.details.guardian_phone ?? ''} onChange={(e) => setD('guardian_phone', e.target.value)} /></div>
        <Pick label="Class" value={f.details.class} options={LEAD_CLASSES} onChange={(v) => setD('class', v)} />
        <div><label className={labelCls}>School / college</label><input className={inputCls} value={f.details.school ?? ''} onChange={(e) => setD('school', e.target.value)} /></div>
        <Pick label="Classroom or online" value={f.details.mode} options={LEAD_MODES} onChange={(v) => setD('mode', v)} />
        <div><label className={labelCls}>Email</label><input className={inputCls} value={f.email} onChange={(e) => set('email', e.target.value)} /></div>
        <div><label className={labelCls}>City</label><input className={inputCls} value={f.city} onChange={(e) => set('city', e.target.value)} /></div>
        <div><label className={labelCls}>Program interested in</label><input className={inputCls} value={f.program} onChange={(e) => set('program', e.target.value)} placeholder="Offline Batch, Mock tests…" /></div>
        <div><label className={labelCls}>Exam</label><input className={inputCls} value={f.exam} onChange={(e) => set('exam', e.target.value)} /></div>
        <div>
          <label className={labelCls}>Source</label>
          <select className={inputCls} value={f.source} onChange={(e) => set('source', e.target.value)}>
            {Array.from(new Set([f.source, ...MANUAL_SOURCES, 'contact', 'admission', 'form', 'list'])).map((s) => <option key={s} value={s}>{LEAD_SOURCES[s] ?? s}</option>)}
          </select>
        </div>
        {!isNew && f.message && (
          <div className="sm:col-span-2 rounded-lg bg-[#F2F3F8] px-3 py-2 text-sm text-gray-700"><span className="text-xs font-semibold text-gray-500 block mb-0.5">Message from form</span>{f.message}</div>
        )}
      </div>
      {!isNew && (f.details.form || answers.length > 0) && (
        <dl className="mt-3 rounded-lg bg-[#F2F3F8] px-3 py-2 text-sm text-gray-700">{f.details.form && <div><dt className="inline text-xs font-semibold text-gray-500">Lead form: </dt><dd className="inline">{f.details.form}</dd></div>}{answers.map(([k, v]) => <div key={k}><dt className="inline text-xs font-semibold text-gray-500">{k}: </dt><dd className="inline">{v}</dd></div>)}</dl>
      )}
      {lead && <LeadTimeline key={calls} leadId={lead.id} invoices={invoices} quotations={quotations} />}
    </Modal>
  );
}

function Pick({ label, value = '', options, onChange }: { label: string; value?: string; options: readonly string[]; onChange: (v: string) => void }) {
  return (
    <label className="block"><span className={labelCls}>{label}</span><select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Not known</option>{Array.from(new Set([...options, ...(value ? [value] : [])])).map((o) => <option key={o}>{o}</option>)}</select></label>
  );
}
