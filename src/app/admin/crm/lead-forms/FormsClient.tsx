'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Badge, btnGhost, btnPrimary, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import ListSelect, { useList } from '@/components/crm/ListSelect';
import { BulkButton, useBulk } from '@/components/crm/Bulk';
import { adminApi } from '@/lib/adminApi';
import { LEAD_SOURCES } from '@/lib/crm';
import { DEFAULT_FIELDS, FIELD_TYPES, KNOWN_FIELDS, slugify, THANKS, type FieldType, type FormField, type LeadForm } from '@/lib/leadForms';

/** `optionText` keeps what is being typed, one option per line. */
type EditField = FormField & { id: number; optionText: string };
type Draft = Omit<LeadForm, 'id' | 'fields'> & { id: number | null; fields: EditField[] };
let nextId = 1;
const edit = (f: FormField): EditField => ({ ...f, id: nextId++, optionText: f.options.join('\n') });
const blank = (): Omit<Draft, 'fields'> => ({ id: null, title: '', slug: '', subtitle: '', source: 'form', success_message: THANKS, assign_to: '', active: true });
const linkOf = (slug: string) => `${typeof window === 'undefined' ? '' : window.location.origin}/f/${slug}`;

export default function FormsClient({ initial, counts, team, sharing }: { initial: LeadForm[]; counts: Record<number, { n: number; won: number }>; team: string[]; sharing: boolean }) {
  const classes = useList('classes').shown, exams = useList('exams').shown, modes = useList('modes').shown;
  /** A ready-made question starts with the CRM's own choices. */
  const fresh = (f: FormField) => { const own = { class: classes, exam: exams, mode: modes }[f.key]; return edit(own ? { ...f, options: own.map((o) => o.label) } : f); };
  const [forms, setForms] = useState(initial);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(0);
  const [qr, setQr] = useState<{ form: LeadForm; image: string } | null>(null);
  const set = (patch: Partial<Draft>) => setDraft((d) => d && { ...d, ...patch });
  const setField = (id: number, patch: Partial<EditField>) => setDraft((d) => d && { ...d, fields: d.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)) });
  const open = (d: Draft) => { setErr(''); setDraft(d); };

  function move(index: number, by: number) {
    if (!draft) return;
    const fields = [...draft.fields], [f] = fields.splice(index, 1);
    fields.splice(index + by, 0, f); set({ fields });
  }
  async function send(d: Omit<Draft, 'fields'> & { fields: FormField[] }) {
    const { form } = await adminApi<{ form: LeadForm }>(d.id ? `/api/admin/crm/lead-forms/${d.id}` : '/api/admin/crm/lead-forms', d.id ? 'PUT' : 'POST', d);
    setForms((l) => (l.some((f) => f.id === form.id) ? l.map((f) => (f.id === form.id ? form : f)) : [form, ...l]));
  }
  async function save() {
    if (!draft) return;
    setBusy(true); setErr('');
    try {
      await send({ ...draft, fields: draft.fields.map(({ key, label, type, required, optionText }) => ({ key, label, type, required, options: optionText.split('\n') })) });
      setDraft(null);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  async function toggle(f: LeadForm) {
    setBusy(true);
    try { await send({ ...f, active: !f.active }); } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  }
  async function remove(f: LeadForm) {
    if (!confirm(`Delete the form "${f.title}"? Its link stops working. The leads it brought stay.`)) return;
    try { await adminApi(`/api/admin/crm/lead-forms/${f.id}`, 'DELETE'); setForms((l) => l.filter((x) => x.id !== f.id)); } catch (e) { alert((e as Error).message); }
  }
  const bulk = useBulk(forms, (f) => f.id, (f) => f.title);
  const turn = (active: boolean) => bulk.each(active ? 'opened' : 'closed', (f) => send({ ...f, active }));
  async function showQr(form: LeadForm) {
    const { default: QRCode } = await import('qrcode');
    setQr({ form, image: await QRCode.toDataURL(linkOf(form.slug), { width: 800, margin: 2 }) });
  }
  const unused = draft ? KNOWN_FIELDS.filter((k) => !draft.fields.some((f) => f.key === k.key)) : [];

  return (
    <>
      <div className="flex justify-end mb-4"><button className={btnPrimary} onClick={() => open({ ...blank(), fields: DEFAULT_FIELDS.map(fresh) })}>+ New form</button></div>
      {!sharing && <p className="mb-4 rounded-xl px-4 py-3 text-sm bg-[#FDF0DC] text-[#7A3A0C]">New leads are not given to anyone yet. In <Link href="/admin/crm/team" className="font-semibold underline">Team &amp; access</Link>, turn on “Give new leads to this person automatically” for your telecallers.</p>}
      {forms.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5E9F2] px-5 py-12 text-center"><p className="font-semibold text-[#07133B]">No forms yet</p><p className="mt-1 text-sm text-gray-600">Make one for each place you use it: a school seminar, a banner, an Instagram ad. Then you can see which one brings admissions.</p></div>
      ) : (
        <><label className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-gray-700">{bulk.allBox} Select all</label>
        {bulk.bar(<><BulkButton onClick={() => turn(true)}>Open</BulkButton><BulkButton onClick={() => turn(false)}>Close</BulkButton>
          <BulkButton danger onClick={() => confirm(`Delete ${bulk.names()}? Their links stop working. The leads they brought stay.`) && bulk.each('deleted', async (f) => { await adminApi(`/api/admin/crm/lead-forms/${f.id}`, 'DELETE'); setForms((l) => l.filter((x) => x.id !== f.id)); })}>Delete</BulkButton></>)}
        <div className="grid md:grid-cols-2 gap-4">
          {forms.map((f) => {
            const c = counts[f.id] ?? { n: 0, won: 0 };
            return (
              <article key={f.id} className="bg-white rounded-2xl border border-[#E5E9F2] p-5">
                <div className="flex items-start justify-between gap-3"><h2 className="font-bold text-[#07133B] flex items-start gap-2"><span>{bulk.box(f)}</span>{f.title}</h2><Badge {...(f.active ? { label: 'Open', color: '#0F7A4E', bg: '#CAF4DE' } : { label: 'Closed', color: '#6B7280', bg: '#F3F4F6' })} /></div>
                <p className="mt-1 text-sm break-all"><a className="font-semibold text-[#0056D2]" href={`/f/${f.slug}`} target="_blank" rel="noopener noreferrer">/f/{f.slug}</a></p>
                <p className="mt-2 text-sm text-gray-600"><b className="text-gray-900">{c.n}</b> leads, <b className="text-gray-900">{c.won}</b> admissions · {LEAD_SOURCES[f.source] ?? f.source} · {f.assign_to ? `goes to ${f.assign_to}` : 'shared equally'}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className={btnSecondary} onClick={() => navigator.clipboard.writeText(linkOf(f.slug)).then(() => setCopied(f.id))}>{copied === f.id ? 'Link copied' : 'Copy link'}</button>
                  <button className={btnSecondary} onClick={() => showQr(f)}>QR code</button>
                  <button className={btnGhost} onClick={() => open({ ...f, fields: f.fields.map(edit) })}>Edit</button>
                  <button className={btnGhost} disabled={busy} onClick={() => toggle(f)}>{f.active ? 'Close form' : 'Open again'}</button>
                  <button className={`${btnGhost} !text-red-600`} onClick={() => remove(f)}>Delete</button>
                </div>
              </article>
            );
          })}
        </div></>
      )}

      {draft && (
        <Modal wide title={draft.id ? `Edit ${draft.title}` : 'New lead form'} onClose={() => setDraft(null)} footer={<button className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save form'}</button>}>
          {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
          <div className="grid sm:grid-cols-2 gap-3">
            <label><span className={labelCls}>Title *</span><input className={inputCls} value={draft.title} placeholder="Free CLAT counselling" onChange={(e) => set({ title: e.target.value, ...(!draft.id && draft.slug === slugify(draft.title) ? { slug: slugify(e.target.value) } : {}) })} /></label>
            <label><span className={labelCls}>Link: /f/…</span><input className={inputCls} value={draft.slug} placeholder="free-clat-counselling" onChange={(e) => set({ slug: e.target.value })} onBlur={() => set({ slug: slugify(draft.slug) })} /></label>
            <label className="sm:col-span-2"><span className={labelCls}>Line under the title</span><input className={inputCls} value={draft.subtitle} placeholder="Fill this in and our counsellor will call you" onChange={(e) => set({ subtitle: e.target.value })} /></label>
            <ListSelect list="sources" label="Where will you use it?" blank={null} omit={['contact', 'admission', 'clat-navigator', 'list']} value={draft.source} onChange={(v) => set({ source: v || 'form' })} />
            <label><span className={labelCls}>Give these leads to</span><select className={inputCls} value={draft.assign_to} onChange={(e) => set({ assign_to: e.target.value })}><option value="">Share equally</option>{[...new Set([...(draft.assign_to ? [draft.assign_to] : []), ...team])].map((n) => <option key={n}>{n}</option>)}</select></label>
            <label className="sm:col-span-2"><span className={labelCls}>Message after sending</span><input className={inputCls} value={draft.success_message} onChange={(e) => set({ success_message: e.target.value })} /></label>
          </div>
          {draft.id && <p className="mt-2 text-xs text-gray-500">If you change the link, old links and printed QR codes stop working.</p>}

          <h4 className="mt-5 mb-2 font-bold text-sm text-[#07133B]">Questions</h4>
          <ol className="space-y-2">
            {draft.fields.map((f, i) => {
              const fixed = f.key === 'name' || f.key === 'phone', own = !KNOWN_FIELDS.some((k) => k.key === f.key);
              return (
                <li key={f.id} className="rounded-xl border border-[#E5E9F2] p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <input aria-label={`Question ${i + 1}`} className={`${inputCls} flex-1 min-w-48`} value={f.label} placeholder="Write your question" onChange={(e) => setField(f.id, { label: e.target.value })} />
                    {own && <select aria-label="Kind of answer" className={`${inputCls} !w-auto`} value={f.type} onChange={(e) => setField(f.id, { type: e.target.value as FieldType })}>{FIELD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select>}
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700"><input type="checkbox" checked={fixed || f.required} disabled={fixed} onChange={(e) => setField(f.id, { required: e.target.checked })} /> Must answer</label>
                    <span className="flex">
                      <button type="button" className={btnGhost} aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                      <button type="button" className={btnGhost} aria-label="Move down" disabled={i === draft.fields.length - 1} onClick={() => move(i, 1)}>↓</button>
                      {!fixed && <button type="button" className={`${btnGhost} !text-red-600`} onClick={() => set({ fields: draft.fields.filter((x) => x.id !== f.id) })}>Remove</button>}
                    </span>
                  </div>
                  {f.key === 'program' && <p className="mt-2 text-xs text-gray-600">People choose from the courses and batches on the website. New ones appear by themselves.</p>}
                  {f.type === 'select' && <label className="mt-2 block"><span className={labelCls}>Options, one on each line</span><textarea rows={3} className={inputCls} value={f.optionText} onChange={(e) => setField(f.id, { optionText: e.target.value })} /></label>}
                </li>
              );
            })}
          </ol>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-gray-600">Add:</span>
            {unused.map((k) => <button key={k.key} type="button" className={btnGhost} style={{ border: '1px solid #E5E9F2' }} onClick={() => set({ fields: [...draft.fields, fresh(k)] })}>{k.label}</button>)}
            <button type="button" className={btnSecondary} onClick={() => set({ fields: [...draft.fields, edit({ key: 'new', label: '', type: 'text', required: false, options: [] })] })}>+ Your own question</button>
          </div>
        </Modal>
      )}

      {qr && (
        <Modal title={`QR code: ${qr.form.title}`} onClose={() => setQr(null)} footer={<a className={btnPrimary} href={qr.image} download={`qr-${qr.form.slug}.png`}>Download</a>}>
          {/* eslint-disable-next-line @next/next/no-img-element -- made in the browser */}
          <img src={qr.image} alt={`QR code that opens ${linkOf(qr.form.slug)}`} className="mx-auto w-64" />
          <p className="mt-2 text-center text-sm text-gray-600 break-all">{linkOf(qr.form.slug)}</p>
          <p className="mt-1 text-center text-xs text-gray-500">Print it on banners, pamphlets or at the front desk.</p>
        </Modal>
      )}
    </>
  );
}
