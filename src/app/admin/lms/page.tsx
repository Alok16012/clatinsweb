export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { getBatches, getCourses, getFaculty } from '@/lib/getData';
import { getLmsStats, LMS_GROUPS, LMS_URL, lmsLink } from '@/lib/lms';
import { btnPrimary, HubLink, PageHeader, StatCard } from '@/components/admin/AdminUI';

export default async function LmsHub() {
  if (!(await isAuthenticated())) redirect('/admin/login');
  const [courses, batches, faculty, stats] = await Promise.all([getCourses(), getBatches(), getFaculty(), getLmsStats()]);

  return (
    <div className="max-w-7xl">
      <PageHeader
        eyebrow="LMS · Learning Management"
        title="CLATians LMS"
        subtitle="Student app, teacher portal, parent portal — one place to run classes, tests, free resources and fees."
        actions={<a href={lmsLink('/admin')} target="_blank" rel="noopener noreferrer" className={btnPrimary}>Open LMS Admin ↗</a>}
      />

      {/* Live numbers from the LMS database */}
      {stats ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
          <StatCard label="Students" value={stats.students} href={lmsLink('/admin/students')} tone="#6D28D9" />
          <StatCard label="Teachers" value={stats.teachers} href={lmsLink('/admin/staff')} />
          <StatCard label="Parents" value={stats.parents} href={lmsLink('/admin/parents')} />
          <StatCard label="Upcoming classes" value={stats.upcomingClasses} href={lmsLink('/admin/classes')} tone="#0F7A4E" />
          <StatCard label="Open doubts" value={stats.openDoubts} href={lmsLink('/admin/doubts')} tone={stats.openDoubts ? '#B42318' : '#0056D2'} />
          <StatCard label="Overdue fees" value={stats.overdueFees} href={lmsLink('/admin/fees')} tone={stats.overdueFees ? '#B42318' : '#0056D2'} />
        </div>
      ) : (
        <div className="mb-8 rounded-xl px-4 py-3 text-sm" style={{ background: '#F5F8FF', color: '#1F3A8A', border: '1px solid #DCE6FF' }}>
          ℹ️ Live LMS numbers appear here once <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded">LMS_DATABASE_URL</code> is added to the website&apos;s environment variables (the same pooler connection string the LMS uses, read-only). All links below already work.
        </div>
      )}

      {/* Catalog — owned by the website, synced into the app */}
      <div className="flex items-end justify-between gap-3 mb-3">
        <div>
          <h2 className="font-semibold text-gray-900">Course catalog</h2>
          <p className="text-xs text-gray-500">Edited here — shows on clatians.com and syncs into the LMS app (LMS Admin → Courses → Sync catalog).</p>
        </div>
      </div>
      <div className="grid sm:grid-cols-3 gap-4 mb-10">
        <HubLink href="/admin/courses" icon="📚" title="Courses" desc="Programs, categories, curriculum, fees" count={courses.length} />
        <HubLink href="/admin/batches" icon="📅" title="Batches" desc="Dates, seats, fees, EMI, faculty" count={batches.length} />
        <HubLink href="/admin/faculty" icon="👨‍🏫" title="Faculty" desc="Teacher profiles shown on site & app" count={faculty.length} />
      </div>

      {/* LMS admin sections */}
      <div className="mb-3">
        <h2 className="font-semibold text-gray-900">Manage the LMS</h2>
        <p className="text-xs text-gray-500">Opens the LMS admin in a new tab. Log in once with your LMS admin account — the session lasts 7 days.</p>
      </div>
      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
        {LMS_GROUPS.map((g) => (
          <section key={g.title} className="bg-white rounded-xl border border-gray-100 overflow-hidden">
            <h3 className="px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#6D28D9] bg-[#F5F3FF]">{g.title}</h3>
            <ul className="divide-y divide-gray-50">
              {g.items.map((it) => {
                const n = it.stat && stats ? stats[it.stat] : undefined;
                return (
                  <li key={it.href}>
                    <a href={lmsLink(it.href)} target="_blank" rel="noopener noreferrer" className="group flex items-start gap-3 px-4 py-3 hover:bg-gray-50">
                      <span className="text-lg leading-none mt-0.5">{it.icon}</span>
                      <span className="flex-1 min-w-0">
                        <span className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-gray-900 group-hover:text-[#6D28D9]">{it.label}</span>
                          {n !== undefined && n > 0 && <span className="text-[11px] font-bold px-1.5 rounded-full bg-[#EDE9FE] text-[#6D28D9]">{n}</span>}
                        </span>
                        <span className="block text-xs text-gray-500">{it.desc}</span>
                      </span>
                      <span className="text-gray-300 group-hover:text-[#6D28D9] text-sm">↗</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <div className="mt-8 grid sm:grid-cols-3 gap-4">
        {[
          ['📱', 'Student app', '/', 'What students see on web & Android'],
          ['👩‍🏫', 'Teacher portal', '/teacher', 'Content, classes, tests, doubts'],
          ['👪', 'Parent portal', '/parent', 'Attendance, tests, fees per child'],
        ].map(([icon, title, path, desc]) => (
          <a key={path} href={lmsLink(path)} target="_blank" rel="noopener noreferrer" className="bg-white rounded-xl p-4 border border-gray-100 flex items-center gap-3 hover:shadow-md transition">
            <span className="text-2xl">{icon}</span>
            <span className="flex-1"><span className="block text-sm font-semibold text-gray-900">{title} ↗</span><span className="block text-xs text-gray-500">{desc}</span></span>
          </a>
        ))}
      </div>
      <p className="mt-4 text-xs text-gray-400">LMS: <Link href={LMS_URL} target="_blank" className="underline">{LMS_URL.replace('https://', '')}</Link></p>
    </div>
  );
}
