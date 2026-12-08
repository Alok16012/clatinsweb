import Link from 'next/link';
import Navbar from '@/components/Navbar';
import HeroSection from '@/components/HeroSection';
import StatsSection from '@/components/StatsSection';
import MentorsStrip from '@/components/MentorsStrip';
import CourseTabsSection from '@/components/CourseTabsSection';
import ExamsSection from '@/components/ExamsSection';
import BlogsScrollSection from '@/components/BlogsScrollSection';
import TestimonialsSection from '@/components/TestimonialsSection';
import FacultySection from '@/components/FacultySection';
import FAQSection from '@/components/FAQSection';
import CollegePredictorSection from '@/components/CollegePredictorSection';
import Footer from '@/components/Footer';
import { getExams, getFaculty, getHomeContent } from '@/lib/getData';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [faculty, homeContent, exams] = await Promise.all([getFaculty(), getHomeContent(), getExams()]);

  return (
    <main>
      <Navbar />
      <HeroSection content={homeContent.hero} />
      <MentorsStrip faculty={faculty} stats={homeContent.hero.stats} />
      <ExamsSection exams={exams} />
      <StatsSection stats={homeContent.stats} />

      {/* Courses section */}
      <section style={{ background: '#F2F3F8' }} className="py-6 md:py-12">
        <div className="max-w-7xl mx-auto">

          {/* Desktop header */}
          <div className="hidden md:block text-center mb-7 px-10">
            <span style={{ background: '#E7EEFF', color: '#0056D2', fontSize: '12px', fontWeight: 700, padding: '6px 14px', borderRadius: '99px', display: 'inline-block', marginBottom: '10px' }}>
              {homeContent.courses.eyebrow}
            </span>
            <h2 style={{ color: '#1043E9', fontWeight: 700, fontSize: 'clamp(24px, 3vw, 36px)', marginBottom: '8px' }}>
              {homeContent.courses.title}
            </h2>
            <p style={{ color: '#6B7280', fontSize: '15px', maxWidth: '480px', margin: '0 auto' }}>
              {homeContent.courses.subtitle}
            </p>
          </div>

          {/* Mobile header */}
          <div className="md:hidden flex items-center justify-between px-4 mb-2">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: '#0056D2' }} />
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#0056D2' }}>{homeContent.courses.mobileEyebrow}</span>
              </div>
              <h2 className="font-bold" style={{ color: '#1043E9', fontSize: '20px', lineHeight: 1.2 }}>{homeContent.courses.mobileTitle}</h2>
            </div>
            <Link href={homeContent.courses.seeAllLink} className="text-xs font-bold" style={{ color: '#0056D2' }}>{homeContent.courses.seeAllLabel}</Link>
          </div>

          <div className="md:px-10">
            <CourseTabsSection />
          </div>
        </div>
      </section>

      <BlogsScrollSection />
      <TestimonialsSection content={homeContent.testimonials} />

      {/* Faculty section */}
      <FacultySection faculty={faculty} />

      <FAQSection content={homeContent.faq} />
      <CollegePredictorSection content={homeContent.predictor} />
      <Footer />
    </main>
  );
}
