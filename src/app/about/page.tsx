import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AboutPage from '@/components/AboutPage';
import ManagedPageBanner from '@/components/ManagedPageBanner';
import JsonLd from '@/components/JsonLd';
import { getFaculty } from '@/lib/getData';
import { breadcrumbLd, pageMeta } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta({
  path: '/about',
  title: 'About CLATians – Best CLAT Coaching Institute in Patna, Bihar',
  description: "CLATians is India's most trusted CLAT coaching institute. Founded by NLU alumni, 12+ years of excellence, 5000+ NLU selections. Know our story.",
});

export default async function About() {
  const facultySlugs = (await getFaculty()).map((f) => f.slug);
  return (
    <>
      <JsonLd graph={[breadcrumbLd([['About', '/about']])]} />
      <Navbar />
      <ManagedPageBanner pageKey="about" />
      <AboutPage facultySlugs={facultySlugs} />
      <Footer />
    </>
  );
}
