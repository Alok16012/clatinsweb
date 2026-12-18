export const dynamic = 'force-dynamic';
import { redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { getBlogs, getExams } from '@/lib/getData';
import { HubLink, PageHeader } from '@/components/admin/AdminUI';

export default async function CmsHub() {
  if (!(await isAuthenticated())) redirect('/admin/login');
  const [blogs, exams] = await Promise.all([getBlogs(), getExams()]);

  return (
    <div className="max-w-6xl">
      <PageHeader eyebrow="CMS · Content Management" title="Website content" subtitle="Change text, photos, blogs and pages shown on clatians.com." />

      <h2 className="text-sm font-semibold text-gray-500 mb-3">Pages</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <HubLink href="/admin/home" icon="🏠" title="Home Page" desc="Hero, stats, testimonials, FAQ, predictor and more" />
        <HubLink href="/admin/admission" icon="🎓" title="Admission Page" desc="Hero, scholarship test, form options, FAQ" />
        <HubLink href="/admin/footer" icon="🧭" title="Footer & Global" desc="Logo, phone, navbar links, footer links, socials" />
      </div>

      <h2 className="text-sm font-semibold text-gray-500 mb-3">Content libraries</h2>
      <div className="grid sm:grid-cols-3 gap-4">
        <HubLink href="/admin/blogs" icon="✍️" title="Blogs" desc="Journal posts — also shown inside the LMS app" count={blogs.length} />
        <HubLink href="/admin/exams" icon="🏛️" title="Exams" desc="CLAT, AILET, CUET… exam pages" count={exams.length} />
        <HubLink href="/admin/media" icon="🖼️" title="Media / Photos" desc="Upload images, copy links" />
      </div>
      <p className="mt-4 text-xs text-gray-500">Courses, batches and faculty live under <a href="/admin/lms" className="font-semibold text-[#0056D2]">LMS</a> — they feed both the website and the LMS app.</p>
    </div>
  );
}
