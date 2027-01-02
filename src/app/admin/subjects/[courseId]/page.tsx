import Link from 'next/link';
import { PageHeader } from '@/components/admin/AdminUI';
import { askSyllabus } from '@/lib/appSync';
import { requirePage } from '@/lib/auth';
import type { CourseData } from '@/lib/syllabus';
import SyllabusClient from './SyllabusClient';

export const dynamic = 'force-dynamic';

export default async function SyllabusPage({ params }: { params: Promise<{ courseId: string }> }) {
  await requirePage('lms');
  const courseId = decodeURIComponent((await params).courseId);
  const data = await askSyllabus<CourseData>({ courseId }).catch((e: Error) => e.message);
  return (
    <div className="max-w-6xl">
      <Link href="/admin/subjects" className="inline-block mb-3 text-sm font-semibold text-[#0056D2] hover:underline">← Subjects & Syllabus</Link>
      <PageHeader eyebrow="Syllabus" title={typeof data === 'string' ? 'Syllabus' : data.course.name} subtitle="Subject → chapter → topic. Each topic can have a video, notes and tests." />
      {typeof data === 'string' ? <p role="alert" className="rounded-xl border border-[#F6DDB4] bg-[#FDF0DC] px-4 py-3 text-sm text-[#7A3A0C]">{data}. Please reload the page in a minute.</p> : <SyllabusClient initial={data} />}
    </div>
  );
}
