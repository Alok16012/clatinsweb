import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import JsonLd from '@/components/JsonLd';
import { getExams } from '@/lib/getData';
import { breadcrumbLd, clip, listLd, pageMeta } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta({
  title: 'Law Entrance Exams in India: CLAT, AILET, CUET, MH-CET Law | CLATians',
  description: 'Pattern, syllabus, eligibility, dates and participating colleges for every major law entrance exam in India: CLAT, AILET, CUET, MH-CET Law, AIL LET and LSAT.',
  path: '/exams',
});

export default async function ExamsIndexPage() {
  const exams = await getExams();
  return (
    <>
      <JsonLd graph={[breadcrumbLd([['Exams', '/exams']]), listLd('Law entrance exams', exams.map((e) => ({ name: e.fullName || e.code, path: `/exams/${e.slug}` })))]} />
      <Navbar />
      <main style={{ background: '#F2F3F8' }} className="pb-20 md:pb-0">
        <section className="py-10 md:py-16" style={{ background: 'linear-gradient(180deg,#E7EEFF 0%,#F5F8FF 60%,#FFFFFF 100%)' }}>
          <div className="max-w-7xl mx-auto px-4">
            <h1 className="text-3xl md:text-5xl font-bold text-[#07133B]">Law Entrance Exams</h1>
            <p className="text-gray-500 mt-3 text-sm md:text-base max-w-2xl">Exam pattern, syllabus, eligibility, dates and colleges for each exam, kept up to date by CLATians.</p>
          </div>
        </section>
        <section className="max-w-7xl mx-auto px-4 py-8 md:py-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          {exams.map((e) => (
            <Link key={e.slug} href={`/exams/${e.slug}`} className="group bg-white border border-gray-100 rounded-2xl p-5 hover:shadow-md transition-all">
              <h2 className="font-bold text-lg" style={{ color: '#1043E9' }}>{e.code}</h2>
              <p className="text-sm font-semibold text-gray-700 mt-0.5">{e.fullName}</p>
              <p className="text-sm text-gray-500 mt-2 leading-relaxed">{clip(e.overview, 150)}</p>
              <p className="text-xs text-gray-500 mt-3">{[e.questions ? `${e.questions} questions` : '', e.duration, e.mode].filter(Boolean).join(' · ')}</p>
              <span className="block mt-4 text-xs font-bold text-[#0056D2]">Read the {e.code} guide →</span>
            </Link>
          ))}
        </section>
      </main>
      <Footer />
    </>
  );
}
