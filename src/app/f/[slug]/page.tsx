export const dynamic = 'force-dynamic';
import type { Metadata } from 'next';
import Link from 'next/link';
import { cache } from 'react';
import { settingsOrDefault, StoreError } from '@/lib/crmStore';
import { formBySlug } from '@/lib/leadStore';
import PublicForm from './PublicForm';

type Props = { params: Promise<{ slug: string }> };
// Before the database setup there are no forms yet, which is the same as a closed one.
const load = cache((slug: string) => formBySlug(slug).catch((e) => { if (e instanceof StoreError && e.status === 503) return null; throw e; }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = await load((await params).slug);
  const title = f ? `${f.title} | CLATians` : 'Form closed | CLATians', description = f?.subtitle || 'CLAT coaching in Patna and online.';
  // Title and text show up when the link is shared on WhatsApp; search engines leave it alone.
  return { title, description, robots: { index: false, follow: false }, openGraph: { title, description }, twitter: null };
}

const NEXT = ['Fill in this short form', 'Our counsellor calls you', 'Ask about courses, batches and fees'];

/** What a student or parent opens from a link or QR code, mostly on a phone. */
export default async function LeadFormPage({ params }: Props) {
  const [f, s] = await Promise.all([load((await params).slug), settingsOrDefault()]);
  const tel = s.phone.replace(/[^\d+]/g, '');
  const call = tel && <a href={`tel:${tel}`} className="inline-flex min-h-11 items-center gap-2 align-middle font-semibold underline-offset-4 hover:underline"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" /></svg>{s.phone}</a>;
  return (
    <main className="min-h-screen bg-[#F3F6FC] lg:grid lg:grid-cols-[minmax(360px,5fr)_7fr]">
      <header className="bg-[#07133B] px-5 pt-5 pb-20 text-white sm:px-8 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:px-12 lg:py-12">
        <div className="mx-auto w-full max-w-xl lg:mx-0 lg:flex lg:max-w-md lg:flex-1 lg:flex-col">
          <Link href="/" className="inline-block w-fit rounded-xl bg-white px-3 py-2"><img src="/logo.png" alt="CLATians" className="h-8 object-contain lg:h-10" /></Link>
          <div className="mt-6 lg:my-auto">
            <h1 className="text-[26px] font-bold leading-[1.2] text-balance sm:text-3xl lg:text-[40px]">{f ? f.title : 'This form is closed'}</h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#C9D6F5] lg:mt-4 lg:text-lg">{f ? f.subtitle : 'You can still reach us by phone or from our contact page.'}</p>
            {f && <ol className="mt-10 hidden space-y-5 lg:block">{NEXT.map((t, i) => <li key={t} className="flex items-center gap-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#4C66B0] text-sm font-bold">{i + 1}</span><span className="text-[#E3EAFB]">{t}</span></li>)}</ol>}
          </div>
          {call && <div className="hidden text-sm text-[#C9D6F5] lg:block">Rather talk to us? <span className="ml-1 text-white">{call}</span></div>}
        </div>
      </header>
      <div className="-mt-14 px-3 pb-10 sm:px-8 lg:mt-0 lg:flex lg:items-center lg:justify-center lg:px-12 lg:py-12">
        <div className="mx-auto w-full max-w-xl">
          <div className="rounded-2xl bg-white p-5 shadow-[0_12px_32px_rgba(7,19,59,0.12)] sm:p-8">
            {f ? <PublicForm form={{ slug: f.slug, title: f.title, subtitle: f.subtitle, fields: f.fields }} phone={s.phone} /> : <Link href="/contact" className="flex min-h-13 items-center justify-center rounded-xl bg-[#0056D2] px-5 font-bold text-white">Contact CLATians</Link>}
          </div>
          {call && <p className="mt-5 text-center text-sm text-gray-600 lg:hidden">Rather talk to us? <span className="ml-1 text-[#0056D2]">{call}</span></p>}
        </div>
      </div>
    </main>
  );
}
