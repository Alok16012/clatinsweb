export const dynamic = 'force-dynamic';
import { redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { getBlogs, getExams, getFaculty } from '@/lib/getData';
import { HubLink, PageHeader } from '@/components/admin/AdminUI';

export default async function CmsHub() {
  if (!(await isAuthenticated())) redirect('/admin/login');
  const [blogs, exams, faculty] = await Promise.all([getBlogs(), getExams(), getFaculty()]);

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
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <HubLink href="/admin/blogs" icon="✍️" title="Blogs" desc="Write and edit Journal posts" count={blogs.length} />
        <HubLink href="/admin/exams" icon="🏛️" title="Exams" desc="CLAT, AILET, CUET… exam pages" count={exams.length} />
        <HubLink href="/admin/faculty" icon="👨‍🏫" title="Faculty" desc="Profiles and photos" count={faculty.length} />
        <HubLink href="/admin/media" icon="🖼️" title="Media / Photos" desc="Upload images, copy links" />
      </div>
    </div>
  );
}
