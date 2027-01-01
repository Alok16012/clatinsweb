export const dynamic = "force-dynamic";
import { can } from '@/lib/access';
import { staffOf } from '@/lib/facultyTeam';
import { requirePage } from '@/lib/auth';
import { redirect, notFound } from 'next/navigation';
import { getFaculty } from '@/lib/getData';
import FacultyForm from '../FacultyForm';

export default async function EditFacultyPage({ params }: { params: Promise<{ slug: string }> }) {
  const who = await requirePage('lms');
  const { slug } = await params;
  const faculty = await getFaculty();
  const member = faculty.find((f) => f.slug === slug);
  if (!member) notFound();
  return <FacultyForm member={member} isNew={false} staff={can(who, 'accounts') ? await staffOf(slug).catch(() => null) : null} />;
}
