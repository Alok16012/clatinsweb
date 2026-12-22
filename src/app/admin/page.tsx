export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isAuthenticated, usingDefaultPassword } from '@/lib/auth';

const modules = [
  {
    key: 'cms', href: '/admin/cms', icon: '🌐', title: 'Website Management', tag: 'CMS',
    desc: 'Home page, admission page, footer, blogs, exams and photos.',
    points: ['Edit page text & photos', 'Write blogs', 'Update exam pages'],
  },
  {
    key: 'crm', href: '/admin/crm', icon: '💼', title: 'CRM', tag: 'Sales & Fees',
    desc: 'Leads, follow-ups, invoices and fee payments.',
    points: ['Website & walk-in leads', 'Follow-up reminders', 'Quotations, invoices & payments'],
  },
  {
    key: 'lms', href: '/admin/lms', icon: '📚', title: 'LMS', tag: 'Learning',
    desc: 'Courses, batches, faculty, students, classes and tests.',
    points: ['Courses & batches', 'Faculty profiles', 'Students & live classes'],
  },
] as const;

export default async function AdminHome() {
  if (!(await isAuthenticated())) redirect('/admin/login');

  return (
    <div className="max-w-5xl mx-auto py-4 md:py-10">
      {usingDefaultPassword() && (
        <p role="alert" className="mb-8 rounded-xl px-4 py-3 text-sm font-semibold" style={{ background: '#FEE4E2', color: '#B42318' }}>
          This admin still uses the default password from the source code. Set ADMIN_PASSWORD in the hosting settings (Netlify → Environment variables) and redeploy.
        </p>
      )}
      <div className="text-center mb-10">
        <span className="chip">● Admin Panel</span>
        <h1 className="section-title mt-3">What do you want to manage?</h1>
        <p className="section-subtitle">Pick a section to open it.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {modules.map((m) => (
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

      <div className="text-center mt-10">
        <Link href="/admin/setup" className="text-xs font-semibold text-[#7A8B94] hover:text-[#0056D2]">⚙️ Database Setup</Link>
      </div>
    </div>
  );
}
