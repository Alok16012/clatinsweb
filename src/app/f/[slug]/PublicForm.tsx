'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { fieldProblem, type FormField, type PublicLeadForm } from '@/lib/leadForms';

const HINTS: Record<string, string> = { name: 'name', phone: 'tel', email: 'email', city: 'address-level2' };
const HOLDERS: Record<string, string> = { phone: '10-digit number', email: 'name@gmail.com' };
/** Few choices are buttons to tap; a long list, such as the courses, opens the phone's own picker. */
const asButtons = (f: FormField) => f.type === 'select' && !f.choices && f.options.length <= 8;

export default function PublicForm({ form, phone }: { form: PublicLeadForm; phone: string }) {
  const ref = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [wrong, setWrong] = useState<Record<string, string>>({});
  const [website, setWebsite] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [thanks, setThanks] = useState('');
  const set = (key: string, v: string) => { setValues((p) => ({ ...p, [key]: v })); setWrong((p) => ({ ...p, [key]: '' })); };

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const problems = Object.fromEntries(form.fields.map((f) => [f.key, fieldProblem(f, values[f.key] ?? '')])), first = form.fields.find((f) => problems[f.key]);
    setWrong(problems); setErr('');
    if (first) { ref.current?.querySelector<HTMLElement>(`[name="${first.key}"]`)?.focus(); return; }
    setBusy(true);
    try {
      const res = await fetch(`/api/lead-forms/${form.slug}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ values, website, page: window.location.href }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not send. Please try again.');
      setThanks(data.message); window.scrollTo({ top: 0 });
    } catch (e) { setErr(e instanceof TypeError ? 'Could not reach us. Check your internet and try again.' : (e as Error).message); } finally { setBusy(false); }
  }

  if (thanks) return (
    <div role="status" className="py-6 text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#CAF4DE] text-[#0F7A4E]"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></span>
      <h2 className="mt-5 text-2xl font-bold text-[#07133B]">Details received</h2>
      <p className="mx-auto mt-2 max-w-sm leading-relaxed text-gray-700">{thanks}</p>
      {phone && <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="mt-6 flex min-h-13 items-center justify-center rounded-xl bg-[#0056D2] font-bold text-white">Call us now</a>}
      <Link href="/courses" className="mt-3 flex min-h-13 items-center justify-center rounded-xl border border-[#B8D0FF] font-semibold text-[#0056D2]">See our courses</Link>
    </div>
  );

  const field = (f: FormField) => {
    const bad = wrong[f.key], id = `q-${f.key}`, value = values[f.key] ?? '';
    const box = `w-full rounded-xl border bg-white px-4 text-base text-gray-900 placeholder:text-gray-500 focus:outline-none focus:border-[#0056D2] focus:ring-3 focus:ring-[#D3E1FF] ${bad ? 'border-red-500' : 'border-[#CBD5E6]'}`;
    const common = { id, name: f.key, value, 'aria-required': f.required, 'aria-invalid': !!bad, 'aria-describedby': bad ? `${id}-e` : undefined, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(f.key, e.target.value) };
    const title = <>{f.label}{!f.required && <span className="font-normal text-gray-500"> (optional)</span>}</>;
    const problem = bad && <p id={`${id}-e`} className="mt-1.5 text-sm font-medium text-red-700">{bad[0].toUpperCase() + bad.slice(1)}</p>;
    if (asButtons(f)) return (
      <fieldset key={f.key} aria-describedby={bad ? `${id}-e` : undefined}>
        <legend className="mb-2 text-[15px] font-semibold text-[#07133B]">{title}</legend>
        <div className="flex flex-wrap gap-2">{f.options.map((o) => (
          <label key={o} className={`relative flex min-h-11 cursor-pointer items-center rounded-xl border px-4 text-[15px] font-medium focus-within:ring-3 focus-within:ring-[#D3E1FF] ${value === o ? 'border-[#0056D2] bg-[#0056D2] text-white' : `bg-white text-gray-800 hover:border-[#0056D2] ${bad ? 'border-red-500' : 'border-[#CBD5E6]'}`}`}>
            <input type="radio" name={f.key} value={o} checked={value === o} onChange={() => set(f.key, o)} onClick={() => { if (value === o && !f.required) set(f.key, ''); }} className="absolute inset-0 cursor-pointer opacity-0" />{o}</label>))}</div>
        {problem}
      </fieldset>
    );
    const groups = [...new Set((f.choices ?? []).map((c) => c.group ?? ''))];
    return (
      <div key={f.key}>
        <label htmlFor={id} className="mb-2 block text-[15px] font-semibold text-[#07133B]">{title}</label>
        {f.type === 'textarea' ? <textarea rows={3} {...common} maxLength={2000} className={`${box} py-3`} />
          : f.type === 'select' ? (
            <div className="relative"><select {...common} className={`${box} h-13 appearance-none truncate !pr-11 ${value ? '' : '!text-gray-500'}`}><option value="">Choose one</option>
              {f.choices ? groups.map((g) => <optgroup key={g} label={g || 'Courses'}>{f.choices!.filter((c) => (c.group ?? '') === g).map((c) => <option key={c.value} value={c.value}>{c.parent ? `\u00a0\u00a0\u00a0${c.value}` : c.value}</option>)}</optgroup>) : f.options.map((o) => <option key={o}>{o}</option>)}</select>
              <svg aria-hidden="true" viewBox="0 0 20 20" className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 8 4 4 4-4" /></svg></div>
          ) : <input {...common} className={`${box} h-13`} autoComplete={HINTS[f.key]} placeholder={HOLDERS[f.type]} type={{ phone: 'tel', email: 'email', number: 'text', text: 'text' }[f.type]} inputMode={f.type === 'phone' ? 'tel' : f.type === 'number' ? 'decimal' : undefined} maxLength={200} />}
        {problem}
      </div>
    );
  };
  return (
    <form ref={ref} onSubmit={send} noValidate className="space-y-5">
      {form.fields.map(field)}
      <div aria-hidden="true" className="absolute -left-[9999px]"><label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label></div>
      {err && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</p>}
      <button disabled={busy} className="!mt-7 min-h-13 w-full rounded-xl bg-[#0056D2] text-base font-bold text-white transition-colors hover:bg-[#0047B3] disabled:opacity-60">{busy ? 'Sending…' : 'Send my details'}</button>
      <p className="!mt-3 text-center text-xs leading-relaxed text-gray-600">We use your details only to contact you about CLATians courses.</p>
    </form>
  );
}
