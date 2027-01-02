import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/admin/AdminUI';
import { can } from '@/lib/access';
import { requirePage } from '@/lib/auth';
import { fmtDate } from '@/lib/crm';
import { settingsOrDefault } from '@/lib/crmStore';
import { websitePrograms } from '@/lib/listStore';
import { placeOf, placeOptions } from '@/lib/places';
import { clock, maxMarks, parentPhone } from '@/lib/students';
import { getTest, listBatches, listStudents, listTestMarks } from '@/lib/studentStore';
import MarksForm from './MarksForm';

export const dynamic = 'force-dynamic';

export default async function TestPage({ params }: { params: Promise<{ id: string }> }) {
  const who = await requirePage('students', 'classes');
  const t = await getTest(Number((await params).id));
  if (!t) notFound();
  const [all, batches, students, inst, programs] = await Promise.all([listTestMarks(), listBatches(), listStudents(), settingsOrDefault(), websitePrograms().catch(() => [])]), options = placeOptions(programs, batches);
  const marks = all.filter((m) => m.test_id === t.id);
  const shown = students.filter((s) => marks.some((m) => m.student_id === s.id) || (s.status === 'active' && (!t.course || placeOf(options, s).course === t.course) && (!t.batch_id || s.batch_id === t.batch_id) && (!t.shift || s.shift === t.shift)));
  const batchName = (id: number | null) => batches.find((b) => b.id === id)?.name ?? '';
  const shift = batches.find((b) => b.id === t.batch_id)?.shifts.find((x) => x.id === t.shift)?.name;
  return (
    <div className="max-w-7xl">
      <Link href="/admin/crm/results" className="print:hidden text-xs font-semibold text-gray-500 hover:text-[#0056D2]">← Results</Link>
      <PageHeader title={t.name} subtitle={[fmtDate(t.date), t.start_time && `${clock(t.start_time)}${t.end_time ? ` – ${clock(t.end_time)}` : ''}`, t.course, batchName(t.batch_id) || 'All batches', shift, t.subject || 'Mock test', `out of ${maxMarks(t)}`].filter(Boolean).join(' · ')} />
      <MarksForm test={t} marks={marks} institute={inst.name} students={shown.map((s) => ({ id: s.id, roll: s.roll, name: s.name, batch: t.batch_id ? '' : batchName(s.batch_id), phone: can(who, 'students') ? parentPhone(s) : null }))} />
    </div>
  );
}
