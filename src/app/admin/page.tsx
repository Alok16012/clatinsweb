export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { getBatches, getBlogs, getCourses, getExams } from '@/lib/getData';
import { getLmsStats, lmsLink } from '@/lib/lms';
import { loadCrm } from '@/lib/adminData';
import { fmtDate, inr, LEAD_STATUSES, statusMeta, todayISO } from '@/lib/crm';
import { Badge, DbNotice, Panel, StatCard } from '@/components/admin/AdminUI';

export default async function AdminDashboard() {
  if (!(await isAuthenticated())) redirect('/admin/login');

  const [courses, batches, exams, blogs, crm, lms] = await Promise.all([
    getCourses(), getBatches(), getExams(), getBlogs(), loadCrm('leads', 'invoices'), getLmsStats(),
  ]);
  const { leads, invoices, warning } = crm;

  const today = todayISO();
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
  const newLeads = leads.filter((l) => l.status === 'new').length;
  const leadsThisWeek = leads.filter((l) => l.created_at >= weekAgo).length;
  const followUps = leads.filter((l) => l.follow_up && l.follow_up <= today && !['converted', 'lost'].includes(l.status));
  const live = invoices.filter((i) => i.status !== 'cancelled');
  const billed = live.reduce((s, i) => s + i.total, 0);
  const collected = live.reduce((s, i) => s + i.paid, 0);

  const modules = [
    {
      key: 'cms', href: '/admin/cms', icon: '🌐', title: 'CMS', subtitle: 'Content Management',
      desc: 'Website pages, photos, blogs and exam pages.',
      grad: 'linear-gradient(135deg,#0047B3,#0056D2 60%,#3FA9F5)',
      stats: [['Blogs', blogs.length], ['Exams', exams.length], ['Pages', 3]],
      links: [['Home page', '/admin/home'], ['Blogs', '/admin/blogs'], ['Photos', '/admin/media']],
    },
    {
      key: 'lms', href: '/admin/lms', icon: '📚', title: 'LMS', subtitle: 'Learning Management',
      desc: 'Courses & batches, plus students, teachers, parents, classes, tests, free resources and fees in the LMS app.',
      grad: 'linear-gradient(135deg,#4C1D95,#6D28D9 60%,#A78BFA)',
      stats: [['Courses', courses.length], ['Batches', batches.length], ['Students', lms ? lms.students : '—']],
      links: [['Courses', '/admin/courses'], ['Batches', '/admin/batches'], ['LMS Admin ↗', lmsLink('/admin')]],
    },
    {
      key: 'crm', href: '/admin/crm', icon: '💼', title: 'CRM', subtitle: 'Leads, Invoices & Payments',
      desc: 'Online + offline leads, follow-ups, invoices and fee collection.',
      grad: 'linear-gradient(135deg,#065F46,#0F7A4E 60%,#34D399)',
      stats: [['New leads', newLeads], ['Invoices', live.length], ['Due', inr(billed - collected)]],
      links: [['Leads', '/admin/leads'], ['New invoice', '/admin/crm/invoices/new'], ['Invoices', '/admin/crm/invoices']],
    },
  ] as const;

  return (
    <div className="max-w-7xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: '#07133B' }}>Welcome back 👋</h1>
        <p className="text-sm text-gray-500 mt-1">Run the CLATians website, classes and admissions from one place.</p>
      </div>

      <DbNotice message={warning} />

      {/* Three modules */}
      <div className="grid md:grid-cols-3 gap-5 mb-8">
        {modules.map((m) => (
          <div key={m.key} className="rounded-2xl overflow-hidden bg-white border border-gray-100 flex flex-col" style={{ boxShadow: '0 2px 8px rgba(99,99,99,0.12)' }}>
            <Link href={m.href} className="relative block p-5 text-white overflow-hidden" style={{ background: m.grad }}>
              <span className="absolute -right-8 -bottom-12 w-36 h-36 rounded-full" style={{ background: 'rgba(255,255,255,0.1)' }} />
              <div className="relative flex items-center gap-3">
                <span className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl" style={{ background: 'rgba(255,255,255,0.18)' }}>{m.icon}</span>
                <div>
                  <div className="text-xl font-bold leading-tight">{m.title}</div>
                  <div className="text-xs" style={{ color: 'rgba(255,255,255,0.85)' }}>{m.subtitle}</div>
                </div>
              </div>
              <p className="relative mt-3 text-[13px]" style={{ color: 'rgba(255,255,255,0.9)' }}>{m.desc}</p>
            </Link>
            <div className="grid grid-cols-3 divide-x divide-gray-100 border-b border-gray-100">
              {m.stats.map(([label, value]) => (
                <div key={label} className="px-3 py-3 text-center">
                  <div className="text-lg font-bold text-gray-900">{value}</div>
                  <div className="text-[11px] text-gray-500">{label}</div>
                </div>
              ))}
            </div>
            <div className="p-4 flex flex-wrap gap-2 mt-auto">
              {m.links.map(([label, href]) => (
                <Link key={href} href={href} {...(href.startsWith('http') || href.startsWith('/api/admin/lms-sso') ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#F2F3F8] text-gray-700 hover:bg-[#E7EEFF] hover:text-[#0056D2]">{label}</Link>
              ))}
              <Link href={m.href} className="text-xs font-semibold px-3 py-1.5 rounded-lg text-[#0056D2] ml-auto hover:underline">Open {m.title} →</Link>
            </div>
          </div>
        ))}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Leads this week" value={leadsThisWeek} hint={`${leads.length} total`} href="/admin/leads" />
        <StatCard label="Follow-ups due" value={followUps.length} hint="Today or overdue" href="/admin/leads?view=followups" tone={followUps.length ? '#B42318' : '#0056D2'} />
        <StatCard label="Fees collected" value={inr(collected)} hint={`of ${inr(billed)} billed`} href="/admin/crm/invoices" tone="#0F7A4E" />
        <StatCard label="LMS students" value={lms ? lms.students : '—'} hint={lms ? `${lms.openDoubts} open doubts · ${lms.upcomingClasses} upcoming classes` : 'Connect LMS database for live numbers'} href="/admin/lms" tone="#6D28D9" />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Panel title="Latest leads" action={<Link href="/admin/leads" className="text-sm font-semibold text-[#0056D2]">View all →</Link>}>
          {leads.length === 0 ? <p className="px-5 py-8 text-sm text-gray-500 text-center">No leads yet.</p> : (
            <div className="divide-y divide-gray-50">
              {leads.slice(0, 6).map((l) => {
                const st = statusMeta(LEAD_STATUSES, l.status);
                return (
                  <Link key={l.id} href={`/admin/leads?lead=${l.id}`} className="px-5 py-3 flex items-center gap-3 hover:bg-gray-50">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-gray-900 truncate">{l.name}</div>
                      <div className="text-xs text-gray-500 truncate">{l.program || l.exam || l.source} · {fmtDate(l.created_at)}</div>
                    </div>
                    <Badge {...st} />
                  </Link>
                );
              })}
            </div>
          )}
        </Panel>

        <Panel title="Follow-ups due" action={<Link href="/admin/leads?view=followups" className="text-sm font-semibold text-[#0056D2]">Open →</Link>}>
          {followUps.length === 0 ? <p className="px-5 py-8 text-sm text-gray-500 text-center">Nothing due. 🎉</p> : (
            <div className="divide-y divide-gray-50">
              {followUps.slice(0, 6).map((l) => (
                <Link key={l.id} href={`/admin/leads?lead=${l.id}`} className="px-5 py-3 flex items-center gap-3 hover:bg-gray-50">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-gray-900 truncate">{l.name} · {l.phone}</div>
                    <div className="text-xs text-gray-500 truncate">{l.notes || l.program || '—'}</div>
                  </div>
                  <span className="text-xs font-semibold" style={{ color: l.follow_up < today ? '#B42318' : '#A1450F' }}>{fmtDate(l.follow_up)}</span>
                </Link>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
