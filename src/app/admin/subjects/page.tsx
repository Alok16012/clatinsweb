import { PageHeader } from '@/components/admin/AdminUI';
import { askSyllabus } from '@/lib/appSync';
import { requirePage } from '@/lib/auth';
import type { SubjectsData } from '@/lib/syllabus';
import SubjectsClient from './SubjectsClient';

export const dynamic = 'force-dynamic';

export default async function SubjectsPage() {
  await requirePage('lms');
  const data = await askSyllabus<SubjectsData>({}).catch((e: Error) => e.message);
  return (
    <div className="max-w-6xl">
      <PageHeader eyebrow="LMS · Course catalog" title="Subjects & Syllabus" subtitle="Open a course to add its chapters, topics, videos and notes. Students see the changes in the app." />
      {typeof data === 'string' ? <p role="alert" className="rounded-xl border border-[#F6DDB4] bg-[#FDF0DC] px-4 py-3 text-sm text-[#7A3A0C]">{data}. Please reload the page in a minute.</p> : <SubjectsClient initial={data} />}
    </div>
  );
}
