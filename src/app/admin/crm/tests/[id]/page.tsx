import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/admin/AdminUI';
import { can } from '@/lib/access';
import { requirePage } from '@/lib/auth';
import { fmtDate } from '@/lib/crm';
import { settingsOrDefault } from '@/lib/crmStore';
import { maxMarks, parentPhone } from '@/lib/students';
import { getTest, listBatches, listStudents, listTestMarks } from '@/lib/studentStore';
import MarksForm from './MarksForm';

export const dynamic = 'force-dynamic';

export default async function TestPage({ params }: { params: Promise<{ id: string }> }) {
  const who = await requirePage('students', 'classes');
  const t = await getTest(Number((await params).id));
  if (!t) notFound();
  const [all, batches, students, inst] = await Promise.all([listTestMarks(), listBatches(), listStudents(), settingsOrDefault()]);
  const marks = all.filter((m) => m.test_id === t.id);
  const shown = students.filter((s) => marks.some((m) => m.student_id === s.id) || (s.status === 'active' && (!t.batch_id || s.batch_id === t.batch_id)));
  const batchName = (id: number | null) => batches.find((b) => b.id === id)?.name ?? '';
  return (
    <div className="max-w-7xl">
      <Link href="/admin/crm/tests" className="print:hidden text-xs font-semibold text-gray-500 hover:text-[#0056D2]">← Tests</Link>
      <PageHeader title={t.name} subtitle={`${fmtDate(t.date)} · ${batchName(t.batch_id) || 'All batches'} · out of ${maxMarks(t)}`} />
      <MarksForm test={t} marks={marks} institute={inst.name} students={shown.map((s) => ({ id: s.id, roll: s.roll, name: s.name, batch: t.batch_id ? '' : batchName(s.batch_id), phone: can(who, 'students') ? parentPhone(s) : null }))} />
    </div>
  );
}
