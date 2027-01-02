'use client';
import { Fragment, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { can, REPORT_AREAS, type Need, type Session } from '@/lib/access';

type NavItem = { href: string; label: string; icon: string; exact?: boolean; external?: boolean; need?: Need; also?: Need[]; section?: string };

// LMS pages open through website-admin single sign-on (see /api/admin/lms-sso).
const lms = (path: string) => `/api/admin/lms-sso?to=${encodeURIComponent(path)}`;
/** `need` is the access a group's links ask for, unless a link says otherwise. */
type NavGroup = { need: Need; key: string; title: string; hub: string; icon: string; items: NavItem[] };

const groups: NavGroup[] = [
  {
    key: 'cms', need: 'website', title: 'Website Management', hub: '/admin/cms', icon: '🌐',
    items: [
      { href: '/admin/home', label: 'Home Page', icon: '🏠' },
      { href: '/admin/admission', label: 'Admission Page', icon: '🎓' },
      { href: '/admin/footer', label: 'Footer & Global', icon: '🧭' },
      { href: '/admin/blogs', label: 'Blogs', icon: '✍️' },
      { href: '/admin/exams', label: 'Exams', icon: '🏛️' },
      { href: '/admin/media', label: 'Media / Photos', icon: '🖼️' },
    ],
  },
  {
    key: 'crm', need: 'billing', title: 'CRM', hub: '/admin/crm', icon: '💼',
    items: [
      { href: '/admin/crm/reports', label: 'Reports', icon: '📊', need: 'rep_fees', also: [...REPORT_AREAS] },
      { href: '/admin/leads', label: 'Leads', icon: '📋', need: 'leads', also: ['my_leads'], section: 'Enquiries' },
      { href: '/admin/crm/lead-forms', label: 'Lead Forms', icon: '🔗', need: 'leads', section: 'Enquiries' },
      { href: '/admin/crm/calling', label: 'Calling Report', icon: '📞', need: 'rep_leads', section: 'Enquiries' },
      { href: '/admin/crm/students', label: 'Students', icon: '🧑‍🎓', need: 'students', section: 'Students' },
      { href: '/admin/crm/batches', label: 'Batches & Timetable', icon: '🏫', need: 'students', section: 'Students' },
      { href: '/admin/crm/student-attendance', label: 'Student Attendance', icon: '✅', need: 'classes', also: ['students'], section: 'Students' },
      { href: '/admin/crm/tests', label: 'Tests', icon: '📝', need: 'classes', also: ['students'], section: 'Students' },
      { href: '/admin/crm/results', label: 'Results', icon: '🏆', need: 'classes', also: ['students'], section: 'Students' },
      { href: '/admin/crm/messages', label: 'Notifications', icon: '🔔', need: 'students', section: 'Students' },
      { href: '/admin/crm/quotations', label: 'Quotations', icon: '📄', section: 'Fees & accounts' },
      { href: '/admin/crm/invoices', label: 'Invoices & Payments', icon: '🧾', section: 'Fees & accounts' },
      { href: '/admin/crm/dues', label: 'Fee Dues', icon: '⏰', section: 'Fees & accounts' },
      { href: '/admin/crm/accounts', label: 'Accounts', icon: '📒', need: 'accounts', section: 'Fees & accounts' },
      { href: '/admin/crm/salaries', label: 'Salaries', icon: '💰', need: 'accounts', section: 'Fees & accounts' },
      { href: '/admin/crm/attendance', label: 'Staff Attendance', icon: '🗓️', need: 'attendance', section: 'Office' },
      { href: '/admin/crm/team', label: 'Team & Access', icon: '👥', need: 'admin', section: 'Office' },
      { href: '/admin/crm/settings', label: 'Billing Settings', icon: '⚙️', need: 'admin', section: 'Office' },
    ],
  },
  {
    key: 'lms', need: 'lms', title: 'LMS', hub: '/admin/lms', icon: '📚',
    items: [
      { href: '/admin/courses', label: 'Courses', icon: '📚' },
      { href: '/admin/batches', label: 'Batches', icon: '📅' },
      { href: lms('/admin/subjects'), label: 'Subjects & Syllabus', icon: '📖', external: true },
      { href: '/admin/faculty', label: 'Faculty', icon: '👨‍🏫' },
      { href: lms('/admin'), label: 'LMS Admin', icon: '🎓', external: true },
      { href: lms('/admin/students'), label: 'Students', icon: '🧑‍🎓', external: true },
      { href: lms('/admin/classes'), label: 'Live Classes', icon: '🎥', external: true },
      { href: lms('/admin/resources'), label: 'Free Resources', icon: '🎁', external: true },
    ],
  },
];

const BLUE = '#0056D2';

export default function AdminShell({ who, children }: { who: Session | null; children: React.ReactNode }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (pathname === '/admin/login' || !who) return <>{children}</>;

  async function handleLogout() {
    try { localStorage.removeItem('admin_token'); } catch { /* ignore */ }
    await fetch('/api/admin/login', { method: 'DELETE' });
    // A full load, so nothing of this person's screens stays in memory.
    window.location.assign('/admin/login');
  }

  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(href + '/'));
  const activeGroup = groups.find((g) => isActive(g.hub) || g.items.some((i) => isActive(i.href)));
  const items = activeGroup?.items.filter((i) => can(who, i.need ?? activeGroup.need) || !!i.also?.some((n) => can(who, n))) ?? [];
  const isHome = pathname === '/admin';
  const close = () => setSidebarOpen(false);

  const linkCls = 'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors';
  const linkState = (on: boolean) => (on ? 'font-semibold bg-[#E7EEFF] text-[#0056D2]' : 'font-medium text-[#5a6a75] hover:bg-[#F7F9FB] hover:text-[#07133B]');

  return (
    <div className="admin-shell min-h-screen flex" style={{ background: '#F7F9FB' }}>
      {!isHome && (
        <aside
          className={`print:hidden fixed inset-y-0 left-0 z-50 w-64 flex flex-col bg-white border-r border-[#E5E9F2] transition-transform duration-200 lg:translate-x-0 lg:static lg:inset-auto ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <div className="px-5 h-16 flex items-center border-b border-[#E5E9F2]">
            <Link href="/admin" className="flex items-center gap-2.5">
              <img src="/logo.png" alt="CLATians" className="h-8 object-contain" />
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#E7EEFF] text-[#0056D2]">Admin</span>
            </Link>
          </div>

          <nav className="flex-1 py-4 px-3 overflow-y-auto">
            <Link href="/admin" onClick={close} className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-[#7A8B94] hover:text-[#0056D2]">
              ← All modules
            </Link>

            {activeGroup ? (
              <>
                <Link
                  href={activeGroup.hub}
                  onClick={close}
                  className="mt-3 mb-3 mx-1 flex items-center gap-3 p-3 rounded-2xl text-white"
                  style={{ background: 'linear-gradient(135deg,#0047B3,#0056D2 60%,#3FA9F5)' }}
                >
                  <span className="w-9 h-9 rounded-xl flex items-center justify-center text-lg" style={{ background: 'rgba(255,255,255,0.18)' }}>{activeGroup.icon}</span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold leading-tight">{activeGroup.title}</span>
                    <span className="block text-[11px]" style={{ color: 'rgba(255,255,255,0.8)' }}>Overview</span>
                  </span>
                </Link>
                <div className="space-y-0.5">
                  {items.map((item, n) => (
                    <Fragment key={item.href}>
                    {item.section && item.section !== items[n - 1]?.section && <div className="px-3 pt-4 pb-1 text-[11px] font-semibold text-[#7A8B94]">{item.section}</div>}
                    {item.external ? (
                      <a href={item.href} target="_blank" rel="noopener noreferrer" className={`${linkCls} ${linkState(false)}`}>
                        <span className="text-base">{item.icon}</span>
                        <span className="flex-1">{item.label}</span>
                        <span className="text-xs opacity-50">↗</span>
                      </a>
                    ) : (
                      <Link href={item.href} onClick={close} className={`${linkCls} ${linkState(isActive(item.href, item.exact))}`}>
                        <span className="text-base">{item.icon}</span>
                        {item.label}
                      </Link>
                    )}
                    </Fragment>
                  ))}
                </div>
              </>
            ) : (
              can(who, 'admin') && <div className="mt-3">
                <Link href="/admin/setup" onClick={close} className={`${linkCls} ${linkState(isActive('/admin/setup'))}`}>
                  <span>⚙️</span> Database Setup
                </Link>
              </div>
            )}
          </nav>

          <div className="px-3 py-3 border-t border-[#E5E9F2] space-y-0.5">
            {who.id !== null && (
              <Link href="/admin/my-account" onClick={close} className={`${linkCls} ${linkState(isActive('/admin/my-account'))}`}>
                <span>👤</span> <span className="truncate">{who.name}</span>
              </Link>
            )}
            <Link href="/" target="_blank" className={`${linkCls} ${linkState(false)}`}>
              <span>🌐</span> View Website
            </Link>
            <button onClick={handleLogout} className={`${linkCls} w-full font-medium text-[#B42318] hover:bg-red-50`}>
              <span>🚪</span> Logout
            </button>
          </div>
        </aside>
      )}

      {sidebarOpen && <div className="print:hidden fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={close} />}

      <div className="flex-1 flex flex-col min-w-0 h-screen print:h-auto">
        <header className="print:hidden sticky top-0 z-30 bg-white border-b border-[#E5E9F2] flex items-center gap-3 px-4 md:px-6 h-16" style={{ boxShadow: '0 1px 6px rgba(16,67,233,0.05)' }}>
          {isHome ? (
            <Link href="/admin" className="flex items-center gap-2.5">
              <img src="/logo.png" alt="CLATians" className="h-8 object-contain" />
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#E7EEFF] text-[#0056D2]">Admin</span>
            </Link>
          ) : (
            <>
              <button onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl bg-[#E7EEFF] text-[#0056D2]" aria-label="Menu">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
              </button>
              <nav className="flex items-center gap-2 text-sm min-w-0">
                <Link href="/admin" className="font-medium text-[#7A8B94] hover:text-[#0056D2]">Admin</Link>
                {activeGroup && (
                  <>
                    <span className="text-[#B8D0FF]">/</span>
                    <Link href={activeGroup.hub} className="font-semibold truncate" style={{ color: BLUE }}>{activeGroup.title}</Link>
                  </>
                )}
              </nav>
            </>
          )}
          <div className="flex-1" />
          <Link href="/" target="_blank" className="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-xl bg-[#E7EEFF] text-[#0056D2] hover:bg-[#DCE6FF]">
            🌐 View Website
          </Link>
          {isHome && who.id !== null && <Link href="/admin/my-account" className="text-sm font-semibold px-3 py-2 rounded-xl text-[#5a6a75] hover:bg-[#F7F9FB] truncate max-w-[40vw]">👤 {who.name}</Link>}
          {isHome && (
            <button onClick={handleLogout} className="text-sm font-semibold px-4 py-2 rounded-xl text-[#B42318] hover:bg-red-50">Logout</button>
          )}
        </header>

        <main className="admin-main flex-1 p-4 md:p-6 lg:p-8 overflow-auto print:overflow-visible print:p-0">{children}</main>
      </div>
    </div>
  );
}
