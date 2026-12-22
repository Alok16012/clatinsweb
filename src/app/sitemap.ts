import type { MetadataRoute } from 'next';
import { getBatches, getBlogs, getCourses, getExams, getFaculty } from '@/lib/getData';
import { abs, batchPath, blogPath, isoDate } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, batches, exams, faculty, blogs] = await Promise.all([getCourses(), getBatches(), getExams(), getFaculty(), getBlogs()]);
  const courseSlugs = new Set(courses.map((c) => c.slug));
  const url = (path: string, priority: number, lastModified?: string) => ({ url: abs(path), priority, ...(lastModified ? { lastModified } : {}) });

  return [
    url('/', 1),
    ...['/courses', '/admission', '/exams'].map((p) => url(p, 0.9)),
    ...courses.map((c) => url(`/courses/${c.slug}`, 0.9)),
    // A batch whose course was deleted has no page of its own.
    ...batches.filter((b) => courseSlugs.has(b.courseSlug)).map((b) => url(batchPath(b), 0.8)),
    ...exams.map((e) => url(`/exams/${e.slug}`, 0.9)),
    ...['/blogs', '/faculty', '/about', '/contact', '/college-predictor'].map((p) => url(p, 0.7, p === '/blogs' && blogs[0] ? isoDate(blogs[0].date) : undefined)),
    ...faculty.map((f) => url(`/faculty/${f.slug}`, 0.5)),
    ...blogs.map((b) => url(blogPath(b.slug), 0.6, isoDate(b.date))),
    url('/privacy-policy', 0.2),
  ];
}
