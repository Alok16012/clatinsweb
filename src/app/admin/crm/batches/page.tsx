import { DbNotice, PageHeader } from '@/components/admin/AdminUI';
import { requirePage } from '@/lib/auth';
import { NEW_BATCH, type Batch, type BatchCard, type Person } from '@/lib/students';
import { listBatches, listStudents } from '@/lib/studentStore';
import { listStaffNames } from '@/lib/team';
import { batchChoices, isOnlineBatch, sameText } from '@/lib/lists';
import { shownOptions } from '@/lib/listStore';
import { everyone } from '@/lib/people';
import BatchesClient from './BatchesClient';

export const dynamic = 'force-dynamic';

export default async function BatchesPage() {
  await requirePage('students');
  let batches: Batch[] = [], people: Person[] = [], warning: string | undefined;
  try {
    const [b, students] = await Promise.all([listBatches(), listStudents()]);
    batches = b;
    people = (await everyone(students, b)).people.filter((p) => p.status === 'active');
  } catch (e) { warning = (e as Error).message; }
  const programs = await shownOptions('programs').catch(() => []);
  const site = batchChoices(programs), known = (name: string) => batches.find((b) => sameText(b.name, name.slice(0, 80)));
  const strength = (name: string) => people.filter((p) => p.batches.some((x) => sameText(x, name))).length;
  const inShift = (b?: Batch) => Object.fromEntries((b?.shifts ?? []).map((x) => [x.id, people.filter((p) => p.batch_id === b!.id && p.shift === x.id).length]));
  // The website's batches come first, in its own order. One without a timetable yet has no id.
  const cards: BatchCard[] = [
    ...site.map((o) => { const b = known(o.value); return { ...(b ?? { ...NEW_BATCH, name: o.value, course: o.value }), id: b?.id ?? null, site: true, online: !!o.online, hint: [o.parent, o.hint].filter(Boolean).join(' · '), students: strength(o.value), in_shift: inShift(b) }; }),
    ...batches.filter((b) => !site.some((o) => sameText(o.value.slice(0, 80), b.name))).map((b) => ({ ...b, site: false, online: isOnlineBatch(programs, b), hint: b.course, students: strength(b.name), in_shift: inShift(b) })),
  ];
  const teachers = await listStaffNames().catch(() => []);
  return (
    <div className="max-w-7xl">
      <div className="print:hidden"><PageHeader eyebrow="CRM · Students" title="Batches & timetable" subtitle="Batches come from the website by themselves. Make their shifts and weekly timetable here." /><DbNotice message={warning} /></div>
      <BatchesClient cards={cards} teachers={teachers.filter((t) => t.active).map((t) => t.name)} />
    </div>
  );
}
