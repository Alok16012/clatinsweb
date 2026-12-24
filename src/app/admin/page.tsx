export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { requirePage, usingDefaultPassword } from '@/lib/auth';
import { can, CRM_AREAS, type Need } from '@/lib/access';

const modules: { key: string; needs: Need[]; href: string; icon: string; title: string; tag: string; desc: string; points: string[] }[] = [
  {
    key: 'cms', needs: ['website'], href: '/admin/cms', icon: '🌐', title: 'Website Management', tag: 'CMS',
    desc: 'Home page, admission page, footer, blogs, exams and photos.',
    points: ['Edit page text & photos', 'Write blogs', 'Update exam pages'],
  },
  {
    key: 'crm', needs: CRM_AREAS, href: '/admin/crm', icon: '💼', title: 'CRM', tag: 'Sales & Fees',
    desc: 'Leads, fees, accounts, attendance and your team.',
    points: ['Leads, quotations & invoices', 'Accounts & salaries', 'Team access & attendance'],
  },
  {
    key: 'lms', needs: ['lms'], href: '/admin/lms', icon: '📚', title: 'LMS', tag: 'Learning',
    desc: 'Courses, batches, faculty, students, classes and tests.',
    points: ['Courses & batches', 'Faculty profiles', 'Students & live classes'],
  },
];

export default async function AdminHome() {
  const who = await requirePage();
  const open = modules.filter((m) => m.needs.some((n) => can(who, n)));
  // For the developer only (hosting logs), never shown on the page.
  if (usingDefaultPassword()) console.warn('[admin] ADMIN_PASSWORD is not set: the default password is in use.');

  return (
    <div className="max-w-5xl mx-auto py-4 md:py-10">
      <div className="text-center mb-10">
        <span className="chip">● Admin Panel</span>
        <h1 className="section-title mt-3">What do you want to manage?</h1>
        <p className="section-subtitle">Pick a section to open it.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {open.map((m) => (
          <Link
            key={m.key}
            href={m.href}
            className="card-hover group bg-white rounded-2xl border border-[#E5E9F2] overflow-hidden flex flex-col"
            style={{ boxShadow: '0 2px 10px rgba(16,67,233,0.06)' }}
          >
            <div className="p-6 flex-1 flex flex-col items-center text-center">
              <span className="w-16 h-16 rounded-full flex items-center justify-center text-3xl bg-[#E7EEFF]">{m.icon}</span>
              <span className="mt-4 text-[11px] font-bold uppercase tracking-wider text-[#0056D2]">{m.tag}</span>
              <span className="mt-1 text-xl font-bold text-[#07133B]">{m.title}</span>
              <span className="mt-2 text-sm text-[#7A8B94]">{m.desc}</span>
              <ul className="mt-4 space-y-1.5 text-left w-full">
                {m.points.map((p) => (
                  <li key={p} className="flex items-center gap-2 text-[13px] text-[#5a6a75]">
                    <span className="w-4 h-4 rounded-full bg-[#CAF4DE] text-[#0F7A4E] text-[10px] flex items-center justify-center font-bold">✓</span>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <span className="block text-center text-sm font-semibold text-white py-3 bg-[#0056D2] group-hover:bg-[#0047B3] transition-colors">
              Open {m.title} →
            </span>
          </Link>
        ))}
      </div>

      {open.length === 0 && <p className="text-center text-sm text-[#7A8B94]">Your login is not allowed to open any section yet. Ask the admin.</p>}

      {who.admin && <div className="text-center mt-10">
        <Link href="/admin/setup" className="text-xs font-semibold text-[#7A8B94] hover:text-[#0056D2]">⚙️ Database Setup</Link>
      </div>}
    </div>
  );
}
