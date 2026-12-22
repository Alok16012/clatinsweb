import JsonLd from '@/components/JsonLd';
import { breadcrumbLd, pageMeta } from '@/lib/seo';

export const metadata = pageMeta({
  title: 'NLU College Predictor by CLAT Rank | CLATians',
  description: 'Enter your expected CLAT rank and category to see which National Law Universities you may get. Free NLU college predictor by CLATians.',
  path: '/college-predictor',
});

export default function CollegeLayout({ children }: { children: React.ReactNode }) {
  return <><JsonLd graph={[breadcrumbLd([['College Predictor', '/college-predictor']])]} />{children}</>;
}
