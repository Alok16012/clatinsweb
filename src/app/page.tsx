import Link from 'next/link';
import Navbar from '@/components/Navbar';
import HeroSection from '@/components/HeroSection';
import FacultyStrip from '@/components/FacultyStrip';
import CourseTabsSection from '@/components/CourseTabsSection';
import ExamsSection from '@/components/ExamsSection';
import BlogsScrollSection from '@/components/BlogsScrollSection';
import TestimonialsSection from '@/components/TestimonialsSection';
import FAQSection from '@/components/FAQSection';
import CollegePredictorSection, { StartPreparationCta } from '@/components/CollegePredictorSection';
import Footer from '@/components/Footer';
import JsonLd from '@/components/JsonLd';
import { getBatches, getBlogs, getCourses, getExams, getFaculty, getHomeContent } from '@/lib/getData';
import { batchCard, blogCard, courseCard, examCard, facultyCard } from '@/lib/cards';
import { faqLd, websiteLd } from '@/lib/seo';

export const metadata = { alternates: { canonical: '/' } };

export default async function Home() {
  const [faculty, homeContent, exams, courses, batches, blogs] = await Promise.all([getFaculty(), getHomeContent(), getExams(), getCourses(), getBatches(), getBlogs()]);

  return (
    <main>
      <JsonLd graph={[websiteLd(), faqLd(homeContent.faq.items)]} />
      <Navbar />
      {/* 1. Attention */}
      <HeroSection content={homeContent.hero} banners={homeContent.banners} />
      {/* 2. Trust — Faculty mentors strip */}
      <FacultyStrip faculty={faculty.slice(0, 10).map(facultyCard)} header={homeContent.facultyStrip} />
      {/* 3. Courses — which program fits me */}
      <section
        id="courses"
        style={{ background: 'linear-gradient(180deg, #FFFFFF 0%, #F4F7FF 18%, #F2F6FF 50%, #F4F7FF 82%, #FFFFFF 100%)' }}
        className="py-8 md:py-14 scroll-mt-16"
      >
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
            <CourseTabsSection courses={courses.map(courseCard)} batches={batches.map(batchCard)} />
          </div>
        </div>
      </section>
      {/* 4. Intent — which exam am I preparing for */}
      <ExamsSection exams={exams.map(examCard)} header={homeContent.examsHeader} />
      {/* 5. Proof — results from real students */}
      <TestimonialsSection content={homeContent.testimonials} />
      {/* 7. Free tool — engagement & lead capture */}
      <CollegePredictorSection content={homeContent.predictor} />
      {/* 8. Content — trust & SEO */}
      <BlogsScrollSection blogs={blogs.slice(0, 30).map(blogCard)} header={homeContent.blogsHeader} />
      {/* 9. Last doubts */}
      <FAQSection content={homeContent.faq} />
      {/* 10. Closing call to action */}
      <StartPreparationCta content={homeContent.predictor} />
      <Footer />
    </main>
  );
}
