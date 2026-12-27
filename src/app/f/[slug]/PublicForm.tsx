'use client';
import { useState } from 'react';
import { answerProblem, type FormField, type PublicLeadForm } from '@/lib/leadForms';

const box = 'w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-base text-gray-900 focus:outline-none focus:border-[#0056D2] focus:ring-2 focus:ring-[#B8D0FF]';
const HINTS: Record<string, string> = { name: 'name', phone: 'tel', email: 'email', city: 'address-level2' };

export default function PublicForm({ form }: { form: PublicLeadForm }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [website, setWebsite] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [thanks, setThanks] = useState('');

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const problem = answerProblem(form.fields, values);
    if (problem) { setErr(problem); return; }
    setBusy(true); setErr('');
    try {
      const res = await fetch(`/api/lead-forms/${form.slug}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ values, website, page: window.location.href }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not send. Please try again.');
      setThanks(data.message);
    } catch (e) { setErr(e instanceof TypeError ? 'Could not reach us. Check your internet and try again.' : (e as Error).message); } finally { setBusy(false); }
  }

  if (thanks) return <div role="status" className="py-6 text-center"><h1 className="text-2xl font-bold text-[#0F7A4E]">Received</h1><p className="mt-2 text-gray-700">{thanks}</p></div>;
  const input = (f: FormField) => {
    const common = { id: `q-${f.key}`, required: f.required, className: box, value: values[f.key] ?? '', autoComplete: HINTS[f.key], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setValues((v) => ({ ...v, [f.key]: e.target.value })) };
    if (f.type === 'textarea') return <textarea rows={3} {...common} />;
    if (f.type === 'select') return <select {...common}><option value="">Choose</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>;
    return <input {...common} type={{ phone: 'tel', email: 'email', number: 'number', text: 'text' }[f.type]} inputMode={f.type === 'phone' ? 'numeric' : undefined} maxLength={200} step={f.type === 'number' ? 'any' : undefined} />;
  };
  return (
    <form onSubmit={send} className="space-y-4">
      <header><h1 className="text-2xl font-bold leading-tight text-[#1043E9]">{form.title}</h1>{form.subtitle && <p className="mt-2 text-gray-600">{form.subtitle}</p>}</header>
      {form.fields.map((f) => <div key={f.key}><label htmlFor={`q-${f.key}`} className="mb-1.5 block text-sm font-semibold text-gray-800">{f.label}{f.required && <span className="text-red-600"> *</span>}</label>{input(f)}</div>)}
      <div aria-hidden="true" className="absolute -left-[9999px]"><label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label></div>
      {err && <p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-[#0056D2] py-3.5 text-base font-bold text-white hover:bg-[#0047B3] disabled:opacity-60">{busy ? 'Sending…' : 'Send'}</button>
      <p className="text-center text-xs text-gray-500">We use your details only to contact you about CLATians courses.</p>
    </form>
  );
}
