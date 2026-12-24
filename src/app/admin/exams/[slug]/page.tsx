export const dynamic = "force-dynamic";
import { requirePage } from '@/lib/auth';
import { redirect, notFound } from 'next/navigation';
import { getExamBySlug } from '@/lib/getData';
import ExamForm from '../ExamForm';

export default async function EditExamPage({ params }: { params: Promise<{ slug: string }> }) {
  await requirePage('website');
  const { slug } = await params;
  const exam = await getExamBySlug(slug);
  if (!exam) notFound();
  return <ExamForm exam={exam} isNew={false} />;
}
