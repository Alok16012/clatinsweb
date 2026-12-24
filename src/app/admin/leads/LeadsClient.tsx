'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { adminApi } from '@/lib/adminApi';
import { downloadCsv } from '@/lib/csv';
import { fmtDate, LEAD_SOURCES, LEAD_STATUSES, statusMeta, todayISO, waLink, type CrmLead, type Invoice, type Quotation } from '@/lib/crm';
import LeadTimeline from './LeadTimeline';
import Modal from '@/components/admin/Modal';
import { Badge, btnGhost, btnPrimary, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';

const MANUAL_SOURCES = ['walk-in', 'phone', 'whatsapp', 'referral', 'social'];
const blankLead = { name: '', phone: '', email: '', city: '', program: '', exam: 'CLAT', source: 'walk-in', status: 'new', notes: '', follow_up: '', message: '', assigned_to: '', allow_duplicate: false };

type Access = { lmsStudentsHref: string; billing: boolean; admission: boolean; team: string[] };

export default function LeadsClient({ initialLeads, invoices, quotations, lmsStudentsHref, billing, admission, team, me }: Access & { initialLeads: CrmLead[]; invoices: Invoice[]; quotations: Quotation[]; me: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [leads, setLeads] = useState(initialLeads);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<string>(params.get('view') === 'followups' ? 'followups' : params.get('status') || 'all');
  const [source, setSource] = useState('all');
  const [person, setPerson] = useState('all');
  const [editing, setEditing] = useState<CrmLead | null>(() => initialLeads.find((l) => l.id === Number(params.get('lead'))) ?? null);
  const [adding, setAdding] = useState(params.get('add') === '1');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const today = todayISO();

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: leads.length, followups: 0 };
    for (const l of leads) {
      c[l.status] = (c[l.status] ?? 0) + 1;
      if (l.follow_up && l.follow_up <= today && !['converted', 'lost'].includes(l.status)) c.followups++;
    }
    return c;
  }, [leads, today]);

  const sources = useMemo(() => Array.from(new Set(leads.map((l) => l.source))).filter(Boolean), [leads]);

  const people = useMemo(() => Array.from(new Set([...(me ? [me] : []), ...leads.map((l) => l.assigned_to)])).filter(Boolean), [leads, me]);

  const shown = leads.filter((l) => {
    if (tab === 'followups') { if (!(l.follow_up && l.follow_up <= today && !['converted', 'lost'].includes(l.status))) return false; }
    else if (tab !== 'all' && l.status !== tab) return false;
    if (source !== 'all' && l.source !== source) return false;
    if (person !== 'all' && l.assigned_to !== (person === 'none' ? '' : person.slice(1))) return false;
    if (q) {
      const s = q.toLowerCase();
      if (![l.name, l.phone, l.email, l.program, l.city, l.notes, l.assigned_to].some((v) => v?.toLowerCase().includes(s))) return false;
    }
    return true;
  });

  function upsert(l: CrmLead) {
    setLeads((prev) => (prev.some((x) => x.id === l.id) ? prev.map((x) => (x.id === l.id ? l : x)) : [l, ...prev]));
  }

  async function quickStatus(l: CrmLead, status: string) {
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
    downloadCsv(`clatians-leads-${today}`, ['ID', 'Date', 'Name', 'Phone', 'Email', 'City', 'Program', 'Exam', 'Source', 'Status', 'Assigned to', 'Follow-up', 'Notes', 'Message'],
      shown.map((l) => [l.id, fmtDate(l.created_at), l.name, l.phone, l.email, l.city, l.program, l.exam, LEAD_SOURCES[l.source] ?? l.source, statusMeta(LEAD_STATUSES, l.status).label, l.assigned_to, l.follow_up, l.notes, l.message]));
  }

  const tabs = [{ value: 'all', label: 'All' }, ...LEAD_STATUSES, { value: 'followups', label: 'Follow-ups due' }];

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-1 text-[#0056D2]">CRM</p>
          <h1 className="text-2xl font-bold" style={{ color: '#1043E9' }}>Leads</h1>
          <p className="text-sm text-gray-500 mt-1">Website enquiries and offline walk-ins in one pipeline.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportCsv} className={btnSecondary}>Export CSV</button>
          <button onClick={() => { setAdding(true); setErr(''); }} className={btnPrimary}>+ Add lead</button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-1.5 overflow-x-auto pb-2 mb-3">
        {tabs.map((t) => {
          const on = tab === t.value;
          return (
            <button key={t.value} onClick={() => setTab(t.value)}
              className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition"
              style={on ? { background: '#0056D2', color: 'white' } : { background: 'white', color: '#374151', border: '1px solid #E5E7EB' }}>
              {t.label} <span className="opacity-70">({counts[t.value] ?? 0})</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, email, notes…" className={`${inputCls} sm:max-w-sm`} />
        <select value={source} onChange={(e) => setSource(e.target.value)} className={`${inputCls} sm:max-w-[200px]`}>
          <option value="all">All sources</option>
          {sources.map((s) => <option key={s} value={s}>{LEAD_SOURCES[s] ?? s}</option>)}
        </select>
        <select value={person} onChange={(e) => setPerson(e.target.value)} aria-label="Assigned to" className={`${inputCls} sm:max-w-[200px]`}>
          <option value="all">Assigned to anyone</option>
          <option value="none">Not assigned</option>
          {people.map((p) => <option key={p} value={`=${p}`}>{p === me ? `Me (${p})` : p}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-x-auto">
        <table className="w-full text-sm min-w-[860px]">
          <thead>
            <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
              <th className="px-4 py-3 font-semibold">Lead</th>
              <th className="px-4 py-3 font-semibold">Interested in</th>
              <th className="px-4 py-3 font-semibold">Source</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Follow-up</th>
              <th className="px-4 py-3 font-semibold">Added</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {shown.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-500">No leads match.</td></tr>}
            {shown.map((l) => {
              const st = statusMeta(LEAD_STATUSES, l.status);
              const due = l.follow_up && l.follow_up <= today && !['converted', 'lost'].includes(l.status);
              return (
                <tr key={l.id} className="hover:bg-gray-50/60">
                  <td className="px-4 py-3">
                    <button onClick={() => setEditing(l)} className="font-semibold text-gray-900 hover:text-[#0056D2] text-left">{l.name}</button>
                    <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                      <a href={`tel:${l.phone}`} className="hover:text-[#0056D2]">{l.phone}</a>
                      <a href={waLink(l.phone)} target="_blank" rel="noopener noreferrer" className="text-[#0F7A4E] font-semibold">WhatsApp</a>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{l.program || '—'}{l.exam ? <span className="text-gray-400"> · {l.exam}</span> : null}</td>
                  <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">{LEAD_SOURCES[l.source] ?? l.source}</td>
                  <td className="px-4 py-3">
                    <select value={l.status} onChange={(e) => quickStatus(l, e.target.value)} aria-label="Status"
                      className="text-xs font-semibold rounded-full px-2.5 py-1 border-0 cursor-pointer focus:ring-2 focus:ring-[#B8D0FF]"
                      style={{ color: st.color, background: st.bg }}>
                      {LEAD_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: due ? '#B42318' : '#4B5563', fontWeight: due ? 600 : 400 }}>{l.follow_up ? fmtDate(l.follow_up) : '—'}{l.assigned_to && <div className="font-normal text-gray-500">{l.assigned_to}</div>}</td>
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
          key={editing?.id ?? 'new'}
          lead={editing}
          busy={busy}
          error={err}
          onClose={() => { setEditing(null); setAdding(false); setErr(''); router.replace('/admin/leads', { scroll: false }); }}
          onSave={(l) => save(l, !editing)}
          onDelete={editing ? () => remove(editing) : undefined}
          lmsStudentsHref={lmsStudentsHref}
          billing={billing}
          admission={admission}
          team={team}
          invoices={invoices.filter((i) => i.lead_id === editing?.id)}
          quotations={quotations.filter((q) => q.lead_id === editing?.id)}
        />
      )}

    </div>
  );
}

function LeadModal({ lead, busy, error, onClose, onSave, onDelete, lmsStudentsHref, billing, admission, team, invoices, quotations }: Access & {
  invoices: Invoice[]; quotations: Quotation[];
  lead: CrmLead | null; busy: boolean; error: string; onClose: () => void;
  onSave: (l: CrmLead | typeof blankLead) => void; onDelete?: () => void;
}) {
  const [f, setF] = useState<CrmLead | typeof blankLead>(lead ?? blankLead);
  const set = (k: string, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));
  const isNew = !lead;

  return (
    <Modal
      title={isNew ? 'Add lead (walk-in / call)' : `Lead · ${lead.name}`}
      onClose={onClose}
      wide
      footer={<>
        {onDelete && <button onClick={onDelete} className="mr-auto text-sm font-semibold text-red-600 hover:underline">Delete</button>}
        {!isNew && billing && <Link href={`/admin/crm/invoices/new?lead=${lead.id}`} className={btnSecondary}>Create invoice</Link>}
        {!isNew && billing && <Link href={`/admin/crm/quotations/new?lead=${lead.id}`} className={btnSecondary}>Create quotation</Link>}
        {!isNew && admission && <Link href={`/admin/crm/students?lead=${lead.id}`} className={btnSecondary}>Take admission</Link>}
        {!isNew && lmsStudentsHref && <a href={lmsStudentsHref} target="_blank" rel="noopener noreferrer" className={btnSecondary} title="Create the student account in the LMS, then mark this lead Converted">Enroll in LMS ↗</a>}
        <button onClick={() => onSave(f)} disabled={busy} className={btnPrimary}>{busy ? 'Saving…' : isNew ? 'Add lead' : 'Save changes'}</button>
      </>}
    >
      {error && <p role="alert" className="mb-3 text-sm text-red-600">{error}</p>}
      {isNew && error.includes('already a lead') && <label className="mb-3 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" onChange={(e) => set('allow_duplicate', e.target.checked)} /> Add anyway</label>}
      <div className="grid sm:grid-cols-2 gap-3">
        <div><label className={labelCls}>Name *</label><input className={inputCls} value={f.name} onChange={(e) => set('name', e.target.value)} /></div>
        <div><label className={labelCls}>Phone *</label><input className={inputCls} value={f.phone} onChange={(e) => set('phone', e.target.value)} /></div>
        <div><label className={labelCls}>Email</label><input className={inputCls} value={f.email} onChange={(e) => set('email', e.target.value)} /></div>
        <div><label className={labelCls}>City</label><input className={inputCls} value={f.city} onChange={(e) => set('city', e.target.value)} /></div>
        <div><label className={labelCls}>Program interested in</label><input className={inputCls} value={f.program} onChange={(e) => set('program', e.target.value)} placeholder="Offline Batch, Mock tests…" /></div>
        <div><label className={labelCls}>Exam</label><input className={inputCls} value={f.exam} onChange={(e) => set('exam', e.target.value)} /></div>
        <div>
          <label className={labelCls}>Source</label>
          <select className={inputCls} value={f.source} onChange={(e) => set('source', e.target.value)}>
            {Array.from(new Set([f.source, ...MANUAL_SOURCES, 'contact', 'admission'])).map((s) => <option key={s} value={s}>{LEAD_SOURCES[s] ?? s}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>Status</label>
          <select className={inputCls} value={f.status} onChange={(e) => set('status', e.target.value)}>
            {LEAD_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
        <div><label className={labelCls}>Next follow-up</label><input type="date" className={inputCls} value={f.follow_up} onChange={(e) => set('follow_up', e.target.value)} /></div>
        <div><label className={labelCls}>Assigned to</label><input className={inputCls} value={f.assigned_to} onChange={(e) => set('assigned_to', e.target.value)} list="team-names" placeholder="Pick or type a name" /><datalist id="team-names">{team.map((n) => <option key={n} value={n} />)}</datalist></div>
        <div className="sm:col-span-2"><label className={labelCls}>Notes (call summary, fee discussed…)</label><textarea rows={3} className={inputCls} value={f.notes} onChange={(e) => set('notes', e.target.value)} /></div>
        {!isNew && f.message && (
          <div className="sm:col-span-2 rounded-lg bg-[#F2F3F8] px-3 py-2 text-sm text-gray-700"><span className="text-xs font-semibold text-gray-500 block mb-0.5">Message from form</span>{f.message}</div>
        )}
      </div>
      {lead && <LeadTimeline leadId={lead.id} invoices={invoices} quotations={quotations} />}
    </Modal>
  );
}

