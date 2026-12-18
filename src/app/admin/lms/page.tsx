export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { getBatches, getCourses } from '@/lib/getData';
import { loadCrm } from '@/lib/adminData';
import { DbNotice, HubLink, PageHeader, Panel, StatCard } from '@/components/admin/AdminUI';

export default async function LmsHub() {
  if (!(await isAuthenticated())) redirect('/admin/login');
  const [courses, batches, { students, warning }] = await Promise.all([getCourses(), getBatches(), loadCrm('students')]);

  const active = students.filter((s) => s.status === 'active');
  const enrolledByBatch = new Map<string, number>();
  for (const s of active) if (s.batch_slug) enrolledByBatch.set(s.batch_slug, (enrolledByBatch.get(s.batch_slug) ?? 0) + 1);
  const seats = batches.filter((b) => b.seats < 900);
  const fillRate = seats.length ? Math.round((seats.reduce((s, b) => s + b.filled, 0) / seats.reduce((s, b) => s + b.seats, 0)) * 100) : 0;

  return (
    <div className="max-w-6xl">
      <PageHeader eyebrow="LMS · Learning Management" title="Courses, batches & students" subtitle="Everything students can join, and who has joined." />
      <DbNotice message={warning} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Courses" value={courses.length} href="/admin/courses" />
        <StatCard label="Batches" value={batches.length} href="/admin/batches" />
        <StatCard label="Active students" value={active.length} href="/admin/lms/students" tone="#6D28D9" />
        <StatCard label="Offline seats filled" value={`${fillRate}%`} hint="Across limited-seat batches" tone="#0F7A4E" />
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <HubLink href="/admin/courses" icon="📚" title="Courses" desc="Programs, categories, curriculum, fees" count={courses.length} />
        <HubLink href="/admin/batches" icon="📅" title="Batches" desc="Dates, seats, fees, EMI, faculty" count={batches.length} />
        <HubLink href="/admin/lms/students" icon="🧑‍🎓" title="Students" desc="Enrollments, batch, fee and status" count={students.length} />
      </div>

      <Panel title="Batch enrollment" action={<Link href="/admin/batches/new" className="text-sm font-semibold text-[#0056D2]">+ New batch</Link>}>
        <div className="divide-y divide-gray-50">
          {batches.slice(0, 12).map((b) => {
            const limited = b.seats < 900;
            const pct = limited ? Math.min(100, Math.round((b.filled / b.seats) * 100)) : 0;
            return (
              <div key={b.slug} className="px-5 py-3 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-gray-900 truncate">{b.name}</div>
                  <div className="text-xs text-gray-500">{b.startDate} · {b.mode}</div>
                </div>
                <div className="text-xs text-gray-600 w-28 text-right">{enrolledByBatch.get(b.slug) ?? 0} in LMS</div>
                <div className="w-36 hidden md:block">
                  {limited ? (
                    <>
                      <div className="flex justify-between text-[11px] text-gray-500 mb-1"><span>{b.filled}/{b.seats} seats</span><span>{pct}%</span></div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct > 80 ? '#DC2626' : '#0056D2' }} /></div>
                    </>
                  ) : <span className="text-[11px] text-gray-400">Open seats</span>}
                </div>
                <Link href={`/admin/batches/${b.slug}`} className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#E7EEFF] text-[#0056D2]">Edit</Link>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
