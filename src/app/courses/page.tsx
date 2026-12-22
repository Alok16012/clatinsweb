import { getBatches, getCourseCategories, getCourses } from '@/lib/getData';
import { breadcrumbLd, listLd, pageMeta } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import CoursesClient from './CoursesClient';

export const dynamic = 'force-dynamic';

// ?cat=… only switches tabs, so every variant shares this one canonical.
export const metadata = pageMeta({
  title: 'CLAT, AILET, CUET & AIL LET Courses — Patna and Online | CLATians',
  description: 'Compare CLATians offline, online, mentorship and mock test batches for CLAT, AILET, CUET, MH-CET Law and AIL LET: schedule, fees, seats and start dates.',
  path: '/courses',
});

export default async function CoursesPage() {
  const [courses, batches, categories] = await Promise.all([getCourses(), getBatches(), getCourseCategories()]);
  return (
    <>
      <JsonLd graph={[breadcrumbLd([['Courses', '/courses']]), listLd('CLATians courses', courses.map((c) => ({ name: c.title, path: `/courses/${c.slug}` })))]} />
      <CoursesClient courses={courses} batches={batches} categories={categories} />
    </>
  );
}
