export const dynamic = 'force-dynamic';
import type { Metadata } from 'next';
import Link from 'next/link';
import { cache } from 'react';
import { StoreError } from '@/lib/crmStore';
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

/** What a student or parent opens from a link or QR code. */
export default async function LeadFormPage({ params }: Props) {
  const f = await load((await params).slug);
  return (
    <main className="min-h-screen px-4 py-8 sm:py-14" style={{ background: 'linear-gradient(180deg, #E7EEFF 0%, #F7F9FB 60%)' }}>
      <div className="mx-auto max-w-lg">
        <Link href="/" className="block w-fit mx-auto mb-6"><img src="/logo.png" alt="CLATians" className="h-12 object-contain" /></Link>
        <div className="rounded-2xl border border-[#E5E9F2] bg-white p-6 sm:p-8" style={{ boxShadow: '0 10px 30px rgba(16,67,233,0.10)' }}>
          {f ? <PublicForm form={{ slug: f.slug, title: f.title, subtitle: f.subtitle, fields: f.fields }} /> : (
            <div className="text-center"><h1 className="text-2xl font-bold text-[#1043E9]">This form is closed</h1><p className="mt-2 text-gray-600">You can still reach us from our contact page.</p><Link href="/contact" className="mt-5 inline-block rounded-xl bg-[#0056D2] px-5 py-3 text-sm font-semibold text-white">Contact CLATians</Link></div>
          )}
        </div>
      </div>
    </main>
  );
}
