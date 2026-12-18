'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { adminFetch } from '@/lib/adminFetch';
import { fmtDate, LEAD_STATUSES, statusMeta, todayISO, type CrmLead } from '@/lib/crm';
import Modal from '@/components/admin/Modal';
import { Badge, btnGhost, btnPrimary, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';

export type BatchOption = { slug: string; name: string; courseSlug: string; fee: string };

const SOURCES: Record<string, string> = {
  contact: '📞 Contact form', admission: '📝 Admission form', 'clat-navigator': '🧭 CLAT Navigator',
  'walk-in': '🚶 Walk-in', phone: '☎️ Phone call', referral: '🤝 Referral', whatsapp: '💬 WhatsApp', social: '📱 Social media',
};
const MANUAL_SOURCES = ['walk-in', 'phone', 'whatsapp', 'referral', 'social'];
const blankLead = { name: '', phone: '', email: '', city: '', program: '', exam: 'CLAT', source: 'walk-in', status: 'new', notes: '', follow_up: '', message: '' };
const feeNum = (s: string) => Number(String(s).replace(/[^\d]/g, '')) || 0;

async function api<T>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await adminFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data as T;
}

export default function LeadsClient({ initialLeads, batches }: { initialLeads: CrmLead[]; batches: BatchOption[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [leads, setLeads] = useState(initialLeads);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<string>(params.get('view') === 'followups' ? 'followups' : params.get('status') || 'all');
  const [source, setSource] = useState('all');
  const [editing, setEditing] = useState<CrmLead | null>(null);
  const [adding, setAdding] = useState(params.get('add') === '1');
  const [converting, setConverting] = useState<CrmLead | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const today = todayISO();

  useEffect(() => {
    const id = Number(params.get('lead'));
    if (id) { const l = initialLeads.find((x) => x.id === id); if (l) setEditing(l); }
  }, [params, initialLeads]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: leads.length, followups: 0 };
    for (const l of leads) {
      c[l.status] = (c[l.status] ?? 0) + 1;
      if (l.follow_up && l.follow_up <= today && !['converted', 'lost'].includes(l.status)) c.followups++;
    }
    return c;
  }, [leads, today]);

  const sources = useMemo(() => Array.from(new Set(leads.map((l) => l.source))).filter(Boolean), [leads]);

  const shown = leads.filter((l) => {
    if (tab === 'followups') { if (!(l.follow_up && l.follow_up <= today && !['converted', 'lost'].includes(l.status))) return false; }
    else if (tab !== 'all' && l.status !== tab) return false;
    if (source !== 'all' && l.source !== source) return false;
    if (q) {
      const s = q.toLowerCase();
      if (![l.name, l.phone, l.email, l.program, l.city, l.notes].some((v) => v?.toLowerCase().includes(s))) return false;
    }
    return true;
  });

  function upsert(l: CrmLead) {
    setLeads((prev) => (prev.some((x) => x.id === l.id) ? prev.map((x) => (x.id === l.id ? l : x)) : [l, ...prev]));
  }

  async function quickStatus(l: CrmLead, status: string) {
    upsert({ ...l, status });
    try { upsert((await api<{ lead: CrmLead }>(`/api/admin/leads/${l.id}`, 'PATCH', { status })).lead); }
    catch (e) { upsert(l); alert((e as Error).message); }
  }

  async function save(l: CrmLead | typeof blankLead, isNew: boolean) {
    setBusy(true); setErr('');
    try {
      const res = isNew
        ? await api<{ lead: CrmLead }>('/api/admin/crm/leads', 'POST', l)
        : await api<{ lead: CrmLead }>(`/api/admin/leads/${(l as CrmLead).id}`, 'PATCH', l);
      upsert(res.lead); setEditing(null); setAdding(false);
      router.replace('/admin/leads', { scroll: false });
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  async function remove(l: CrmLead) {
    if (!confirm(`Delete lead "${l.name}"? This cannot be undone.`)) return;
    try { await api(`/api/admin/leads/${l.id}`, 'DELETE'); setLeads((p) => p.filter((x) => x.id !== l.id)); setEditing(null); }
    catch (e) { alert((e as Error).message); }
  }

  function exportCsv() {
    const head = ['ID', 'Date', 'Name', 'Phone', 'Email', 'City', 'Program', 'Exam', 'Source', 'Status', 'Follow-up', 'Notes', 'Message'];
    const rows = shown.map((l) => [l.id, l.created_at, l.name, l.phone, l.email, l.city, l.program, l.exam, l.source, l.status, l.follow_up, l.notes, l.message]);
    const csv = [head, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `clatians-leads-${today}.csv`;
    a.click();
  }

  const tabs = [{ value: 'all', label: 'All' }, ...LEAD_STATUSES, { value: 'followups', label: '⏰ Follow-ups due' }];

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-1 text-[#0056D2]">CRM</p>
          <h1 className="text-2xl font-bold text-[#07133B]">Leads</h1>
          <p className="text-sm text-gray-500 mt-1">Website enquiries and offline walk-ins in one pipeline.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportCsv} className={btnSecondary}>⬇ Export CSV</button>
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
          {sources.map((s) => <option key={s} value={s}>{SOURCES[s] ?? s}</option>)}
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
                      <a href={`https://wa.me/91${l.phone.replace(/\D/g, '').slice(-10)}`} target="_blank" rel="noopener noreferrer" className="text-[#0F7A4E] font-semibold">WhatsApp</a>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{l.program || '—'}{l.exam ? <span className="text-gray-400"> · {l.exam}</span> : null}</td>
                  <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">{SOURCES[l.source] ?? l.source}</td>
                  <td className="px-4 py-3">
                    <select value={l.status} onChange={(e) => quickStatus(l, e.target.value)} aria-label="Status"
                      className="text-xs font-semibold rounded-full px-2.5 py-1 border-0 cursor-pointer focus:ring-2 focus:ring-[#B8D0FF]"
                      style={{ color: st.color, background: st.bg }}>
                      {LEAD_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: due ? '#B42318' : '#4B5563', fontWeight: due ? 600 : 400 }}>{l.follow_up ? fmtDate(l.follow_up) : '—'}</td>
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
          onConvert={editing ? () => { setConverting(editing); setEditing(null); } : undefined}
        />
      )}

      {converting && (
        <ConvertModal
          lead={converting}
          batches={batches}
          onClose={() => setConverting(null)}
          onDone={(lead, studentId) => { upsert(lead); setConverting(null); router.push(`/admin/lms/students?student=${studentId}`); }}
        />
      )}
    </div>
  );
}

function LeadModal({ lead, busy, error, onClose, onSave, onDelete, onConvert }: {
  lead: CrmLead | null; busy: boolean; error: string; onClose: () => void;
  onSave: (l: CrmLead | typeof blankLead) => void; onDelete?: () => void; onConvert?: () => void;
}) {
  const [f, setF] = useState<CrmLead | typeof blankLead>(lead ?? blankLead);
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));
  const isNew = !lead;

  return (
    <Modal
      title={isNew ? 'Add lead (walk-in / call)' : `Lead · ${lead.name}`}
      onClose={onClose}
      wide
      footer={<>
        {onDelete && <button onClick={onDelete} className="mr-auto text-sm font-semibold text-red-600 hover:underline">Delete</button>}
        {!isNew && <Link href={`/admin/crm/invoices/new?lead=${lead.id}`} className={btnSecondary}>🧾 Create invoice</Link>}
        {onConvert && lead?.status !== 'converted' && <button onClick={onConvert} className={btnSecondary}>🧑‍🎓 Convert to student</button>}
        <button onClick={() => onSave(f)} disabled={busy} className={btnPrimary}>{busy ? 'Saving…' : isNew ? 'Add lead' : 'Save changes'}</button>
      </>}
    >
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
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
            {Array.from(new Set([f.source, ...MANUAL_SOURCES, 'contact', 'admission'])).map((s) => <option key={s} value={s}>{SOURCES[s] ?? s}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>Status</label>
          <select className={inputCls} value={f.status} onChange={(e) => set('status', e.target.value)}>
            {LEAD_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
        <div><label className={labelCls}>Next follow-up</label><input type="date" className={inputCls} value={f.follow_up} onChange={(e) => set('follow_up', e.target.value)} /></div>
        <div className="sm:col-span-2"><label className={labelCls}>Notes (call summary, fee discussed…)</label><textarea rows={3} className={inputCls} value={f.notes} onChange={(e) => set('notes', e.target.value)} /></div>
        {!isNew && f.message && (
          <div className="sm:col-span-2 rounded-lg bg-[#F2F3F8] px-3 py-2 text-sm text-gray-700"><span className="text-xs font-semibold text-gray-500 block mb-0.5">Message from form</span>{f.message}</div>
        )}
      </div>
    </Modal>
  );
}

function ConvertModal({ lead, batches, onClose, onDone }: { lead: CrmLead; batches: BatchOption[]; onClose: () => void; onDone: (l: CrmLead, studentId: number) => void }) {
  const [batch, setBatch] = useState('');
  const [fee, setFee] = useState('');
  const [joined, setJoined] = useState(todayISO());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const b = batches.find((x) => x.slug === batch);

  async function go() {
    setBusy(true); setErr('');
    try {
      const { student } = await api<{ student: { id: number } }>('/api/admin/crm/students', 'POST', {
        name: lead.name, phone: lead.phone, email: lead.email, city: lead.city,
        batch_slug: b?.slug ?? '', batch_name: b?.name ?? '', course_slug: b?.courseSlug ?? '',
        fee_total: Number(fee) || 0, joined_on: joined, lead_id: lead.id, notes: lead.notes,
      });
      const { lead: updated } = await api<{ lead: CrmLead }>(`/api/admin/leads/${lead.id}`, 'PATCH', { status: 'converted' });
      onDone(updated, student.id);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  return (
    <Modal title={`Enroll ${lead.name} as a student`} onClose={onClose}
      footer={<><button onClick={onClose} className={btnSecondary}>Cancel</button><button onClick={go} disabled={busy} className={btnPrimary}>{busy ? 'Enrolling…' : 'Enroll student'}</button></>}>
      {err && <p className="mb-3 text-sm text-red-600">{err}</p>}
      <div className="space-y-3">
        <div>
          <label className={labelCls}>Batch</label>
          <select className={inputCls} value={batch} onChange={(e) => { setBatch(e.target.value); const nb = batches.find((x) => x.slug === e.target.value); if (nb && !fee) setFee(String(feeNum(nb.fee))); }}>
            <option value="">Select batch…</option>
            {batches.map((x) => <option key={x.slug} value={x.slug}>{x.name} — {x.fee}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className={labelCls}>Total fee (₹)</label><input type="number" className={inputCls} value={fee} onChange={(e) => setFee(e.target.value)} /></div>
          <div><label className={labelCls}>Joined on</label><input type="date" className={inputCls} value={joined} onChange={(e) => setJoined(e.target.value)} /></div>
        </div>
        <p className="text-xs text-gray-500">The lead is marked <b>Converted</b> and the student appears in LMS → Students. You can raise the fee invoice from there.</p>
      </div>
    </Modal>
  );
}
