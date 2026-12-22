import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AdmissionPage from '@/components/AdmissionPage';
import ManagedPageBanner from '@/components/ManagedPageBanner';
import { batchPrice, coursePlan } from '@/lib/cards';
import JsonLd from '@/components/JsonLd';
import { breadcrumbLd, faqLd, pageMeta } from '@/lib/seo';
import { getBatches, getCourseCategories, getCourses, getHomeContent } from '@/lib/getData';

export const metadata = pageMeta({
  title: 'Admission & Fees — CLAT Coaching in Patna and Online | CLATians',
  description: 'Admission to CLATians: compare batches and fees, see the scholarship test and apply online. Offline in Patna, online and mentorship. Call 8507700177.',
  path: '/admission',
});

export default async function Admission() {
  const [homeContent, batches, courses, categories] = await Promise.all([
    getHomeContent(),
    getBatches(),
    getCourses(),
    getCourseCategories(),
  ]);

  return (
    <>
      <JsonLd graph={[breadcrumbLd([['Admission', '/admission']]), faqLd(homeContent.admission.faq.items)]} />
      <Navbar />
      <ManagedPageBanner pageKey="admission" />
      <AdmissionPage
        content={homeContent.admission}
        homeTestimonials={homeContent.testimonials}
        batches={batches.map(batchPrice)}
        courses={courses.map(coursePlan)}
        categories={categories}
      />
      <Footer />
    </>
  );
}
