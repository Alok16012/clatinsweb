'use client';
import { useState } from 'react';
import { btnGhost, btnPrimary, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';
import PlaceFilter from '@/components/crm/PlaceFilter';
import WhatsApp from '@/components/crm/WhatsApp';
import { adminApi } from '@/lib/adminApi';
import type { AttendanceNotice } from '@/lib/appSync';
import { ANYWHERE, inPlace, type BatchOption, type Place } from '@/lib/places';

type Person = { id: number; name: string; roll: string; place: Place; parent: string; parentPhone: string; phone: string };
type To = 'all' | 'parent' | 'student';
const TO: [To, string, string][] = [['all', 'All', 'Student and parent'], ['student', 'Student', 'Only the student'], ['parent', 'Parent', 'Only the parent']];

export default function MessagesClient({ institute, options, people }: { institute: string; options: BatchOption[]; people: Person[] }) {
  const templates: [string, string][] = [
    ['Holiday', `Dear {to}, ${institute} will be closed on [date] for [reason]. Classes start again on [date].`],
    ['Parent meeting', `Dear {to}, there is a parent-teacher meeting about {name} on [date] at [time] at ${institute}.`],
    ['Class time change', `Dear {to}, the class of {name} on [date] will be at [new time].`],
    ['Test', `Dear {to}, {name} has a test on [date] at [time]. Please come on time.`],
  ];
  const [place, setPlace] = useState<Place>(ANYWHERE);
  const [q, setQ] = useState('');
  const [to, setTo] = useState<To>('all');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<AttendanceNotice | null>(null);
  const edit = (fn: () => void) => { fn(); setSent(null); };
  const shown = people.filter((p) => inPlace(p.place, place) && `${p.name} ${p.roll}`.toLowerCase().includes(q.trim().toLowerCase()));
  const phones = (p: Person) => [...(to === 'student' ? [] : [['parent', p.parentPhone] as const]), ...(to === 'parent' || p.phone === p.parentPhone && to === 'all' ? [] : [['student', p.phone] as const])];
  const blanks = /\[[^\]]+\]/.test(text), ready = !!text.trim() && !blanks;
  const filled = (p: Person, who: 'parent' | 'student') => text.replaceAll('{to}', who === 'parent' ? p.parent || 'Parent' : p.name).replaceAll('{name}', p.name);
  const numbers = [...new Set(shown.flatMap(phones).map(([, n]) => n.replace(/\D/g, '')).filter((n) => n.length >= 10))];
  const whom = { all: 'students and their parents', student: 'students', parent: 'parents' }[to];

  async function send() {
    if (!confirm(`Send “${title.trim()}” in the app to the ${whom} of ${shown.length} ${shown.length === 1 ? 'student' : 'students'}? It cannot be taken back.`)) return;
    setBusy(true); setSent(null);
    try { setSent((await adminApi<{ notice: AttendanceNotice }>('/api/admin/crm/notifications', 'POST', { ids: shown.map((p) => p.id), to, title, text })).notice); }
    catch (e) { setSent({ ok: false, text: (e as Error).message }); } finally { setBusy(false); }
  }

  return (
    <div>
      <div className="mb-5 bg-white rounded-2xl border border-[#E5E9F2] p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <PlaceFilter options={options} value={place} onChange={(p) => edit(() => setPlace(p))} />
        <label><span className={labelCls}>Student</span><input className={inputCls} placeholder="Name or roll no." value={q} onChange={(e) => edit(() => setQ(e.target.value))} /></label>
      </div>
      <div className="grid lg:grid-cols-2 gap-5 items-start">
        <section className="bg-white rounded-2xl border border-[#E5E9F2] p-5 space-y-3">
          <fieldset><legend className={labelCls}>Send to</legend><div className="grid grid-cols-3 gap-2">{TO.map(([v, name, about]) => <label key={v} className={`rounded-xl border p-3 text-sm cursor-pointer ${to === v ? 'border-[#0056D2] bg-[#E7EEFF]' : 'border-[#E5E9F2]'}`}><span className="flex items-center gap-2 font-semibold text-gray-900"><input type="radio" name="to" checked={to === v} onChange={() => edit(() => setTo(v))} />{name}</span><span className="block text-xs text-gray-600">{about}</span></label>)}</div></fieldset>
          <div className="flex flex-wrap items-center gap-1">{templates.map(([n, t]) => <button key={n} type="button" className={btnGhost} style={{ border: '1px solid #E5E9F2' }} onClick={() => edit(() => { setTitle(n); setText(t); })}>{n}</button>)}</div>
          <label className="block"><span className={labelCls}>Title (shown in the app)</span><input className={inputCls} maxLength={100} placeholder="Holiday on Monday" value={title} onChange={(e) => edit(() => setTitle(e.target.value))} /></label>
          <label className="block"><span className={labelCls}>Message</span><textarea rows={6} maxLength={1000} className={inputCls} value={text} onChange={(e) => edit(() => setText(e.target.value))} /></label>
          <p className="text-xs text-gray-500">{'{name}'} becomes the student&apos;s name, {'{to}'} the name of whoever reads it.{blanks && <b className="text-[#A1450F]"> Fill in the parts in [brackets] first.</b>}</p>
          <div className="flex flex-wrap gap-2"><button className={btnPrimary} disabled={busy || !ready || !title.trim() || !shown.length || sent?.ok} onClick={send}>{busy ? 'Sending…' : sent?.ok ? 'Sent' : `Send in the app (${shown.length})`}</button>
            <button className={btnSecondary} disabled={!numbers.length} onClick={() => navigator.clipboard.writeText(numbers.join(', ')).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); })}>{copied ? 'Copied' : `Copy ${numbers.length} numbers`}</button></div>
          {sent && <p role="status" className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${sent.ok ? 'bg-[#E7F6EE] text-[#0F7A4E]' : 'bg-[#FEF4E8] text-[#A1450F]'}`}>{sent.text}</p>}
          <p className="text-xs text-gray-500">The app reaches only people who have an app login. For the rest, use WhatsApp, or save the copied numbers in a broadcast list and send once.</p>
        </section>
        <section className="bg-white rounded-2xl border border-[#E5E9F2]"><h2 className="px-5 py-3.5 font-bold text-[#07133B] border-b border-[#E5E9F2]">{shown.length} {shown.length === 1 ? 'student' : 'students'}</h2>
          <ul className="divide-y divide-gray-50 max-h-[70vh] overflow-y-auto">
            {shown.length === 0 && <li className="px-5 py-8 text-sm text-gray-500 text-center">No students here.</li>}
            {shown.map((p) => { const r = sent?.reached?.[p.id]; return (
              <li key={p.id} className="px-5 py-2.5 flex flex-wrap items-center gap-2 text-sm"><span className="flex-1 min-w-[10rem]"><b className="text-gray-900">{p.name}</b> <span className="text-xs text-gray-500">{p.roll}</span><span className="block text-xs text-gray-500">{r ? [to !== 'parent' && (r.student ? 'Student told in the app' : 'Student has no app login'), to !== 'student' && (r.parents ? 'Parent told in the app' : 'Parent has no app login')].filter(Boolean).join(', ') : p.parent && `Parent: ${p.parent}`}</span></span>
                {ready ? phones(p).map(([who, n]) => <WhatsApp key={who + text} phone={n} label={`WhatsApp ${who}`} text={filled(p, who)} />) : <span className="text-xs text-gray-400">Write the message first</span>}</li>); })}
          </ul></section>
      </div>
    </div>
  );
}
