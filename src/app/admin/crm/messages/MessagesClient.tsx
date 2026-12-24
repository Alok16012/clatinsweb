'use client';
import { useState } from 'react';
import { btnGhost, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';
import WhatsApp from '@/components/crm/WhatsApp';

type Person = { id: number; name: string; batch_id: number | null; parent: string; phone: string; own: string };

export default function MessagesClient({ institute, batches, people }: { institute: string; batches: { id: number; name: string }[]; people: Person[] }) {
  const templates: [string, string][] = [
    ['Holiday', `Dear Parent, ${institute} will be closed on [date] for [reason]. Classes start again on [date].`],
    ['Parent meeting', `Dear Parent, please join us for a parent-teacher meeting about {name} on [date] at [time] at ${institute}.`],
    ['Class time change', `Dear Parent, the class of {name} on [date] will be at [new time].`],
    ['Test', `Dear Parent, {name} has a test on [date] at [time]. Please make sure they come on time.`],
  ];
  const [batch, setBatch] = useState(0);
  const [to, setTo] = useState<'parent' | 'student'>('parent');
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);
  const shown = people.filter((p) => !batch || p.batch_id === batch);
  const number = (p: Person) => (to === 'parent' ? p.phone : p.own);
  const blanks = /\[[^\]]+\]/.test(text), ready = !!text.trim() && !blanks;
  const numbers = [...new Set(shown.map((p) => number(p).replace(/\D/g, '')).filter((n) => n.length >= 10))];

  return (
    <div className="grid lg:grid-cols-2 gap-5 items-start">
      <section className="bg-white rounded-2xl border border-[#E5E9F2] p-5 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <label><span className={labelCls}>Batch</span><select className={inputCls} value={batch} onChange={(e) => setBatch(Number(e.target.value))}><option value={0}>All students</option>{batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
          <label><span className={labelCls}>Send to</span><select className={inputCls} value={to} onChange={(e) => setTo(e.target.value as 'parent' | 'student')}><option value="parent">Parents</option><option value="student">Students</option></select></label>
        </div>
        <div className="flex flex-wrap items-center gap-1">{templates.map(([n, t]) => <button key={n} className={btnGhost} style={{ border: '1px solid #E5E9F2' }} onClick={() => setText(to === 'student' ? t.replace('Dear Parent', 'Dear {name}') : t)}>{n}</button>)}</div>
        <label className="block"><span className={labelCls}>Message</span><textarea rows={7} className={inputCls} value={text} onChange={(e) => setText(e.target.value)} /></label>
        <p className="text-xs text-gray-500">{'{name}'} becomes the student&apos;s name.{blanks && <b className="text-[#A1450F]"> Fill in the parts in [brackets] first.</b>}</p>
        <button className={btnSecondary} disabled={!numbers.length} onClick={() => navigator.clipboard.writeText(numbers.join(', ')).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); })}>{copied ? 'Copied' : `Copy ${numbers.length} numbers`}</button>
        <p className="text-xs text-gray-500">For a large batch, save these numbers in a WhatsApp broadcast list and send once.</p>
      </section>
      <section className="bg-white rounded-2xl border border-[#E5E9F2]"><h2 className="px-5 py-3.5 font-bold text-[#07133B] border-b border-[#E5E9F2]">{shown.length} students</h2>
        <ul className="divide-y divide-gray-50 max-h-[70vh] overflow-y-auto">
          {shown.length === 0 && <li className="px-5 py-8 text-sm text-gray-500 text-center">No students here.</li>}
          {shown.map((p) => <li key={p.id} className="px-5 py-2.5 flex items-center justify-between gap-3 text-sm"><span><b className="text-gray-900">{p.name}</b><span className="block text-xs text-gray-500">{to === 'parent' ? [p.parent, p.phone].filter(Boolean).join(' · ') : p.own}</span></span>
            {ready ? <WhatsApp key={text + to} phone={number(p)} text={text.replaceAll('{name}', p.name)} /> : <span className="text-xs text-gray-400">Write the message first</span>}</li>)}
        </ul></section>
    </div>
  );
}
