'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

type NavItem = { href: string; label: string; icon: string; exact?: boolean; external?: boolean };

// LMS pages open through website-admin single sign-on (see /api/admin/lms-sso).
const lms = (path: string) => `/api/admin/lms-sso?to=${encodeURIComponent(path)}`;
type NavGroup = { key: string; title: string; hub: string; color: string; items: NavItem[] };

const groups: NavGroup[] = [
  {
    key: 'cms', title: 'CMS · Website', hub: '/admin/cms', color: '#3FA9F5',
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
    key: 'lms', title: 'LMS · Learning', hub: '/admin/lms', color: '#A78BFA',
    items: [
      { href: '/admin/courses', label: 'Courses', icon: '📚' },
      { href: '/admin/batches', label: 'Batches', icon: '📅' },
      { href: '/admin/faculty', label: 'Faculty', icon: '👨‍🏫' },
      { href: lms('/admin'), label: 'LMS Admin', icon: '🎓', external: true },
      { href: lms('/admin/students'), label: 'Students', icon: '🧑‍🎓', external: true },
      { href: lms('/admin/classes'), label: 'Live Classes', icon: '🎥', external: true },
      { href: lms('/admin/resources'), label: 'Free Resources', icon: '🎁', external: true },
    ],
  },
  {
    key: 'crm', title: 'CRM · Sales', hub: '/admin/crm', color: '#34D399',
    items: [
      { href: '/admin/leads', label: 'Leads', icon: '📋' },
      { href: '/admin/crm/invoices', label: 'Invoices & Payments', icon: '🧾' },
    ],
  },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (pathname === '/admin/login') return <>{children}</>;

  async function handleLogout() {
    try { localStorage.removeItem('admin_token'); } catch { /* ignore */ }
    await fetch('/api/admin/login', { method: 'DELETE' });
    router.push('/admin/login');
  }

  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(href + '/'));
  const activeGroup = groups.find((g) => isActive(g.hub) || g.items.some((i) => isActive(i.href)));

  const linkCls = 'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors';
  const linkStyle = (on: boolean) => (on ? { background: '#0056D2', color: 'white' } : { color: 'rgba(255,255,255,0.68)' });

  return (
    <div className="min-h-screen flex" style={{ background: '#F2F3F8' }}>
      <aside
        className={`print:hidden fixed inset-y-0 left-0 z-50 w-64 flex flex-col transition-transform duration-200 lg:translate-x-0 lg:static lg:inset-auto ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ background: '#07133B' }}
      >
        <div className="px-5 py-4 border-b border-white/10">
          <Link href="/admin" className="flex items-center gap-3">
            <img src="/logo.png" alt="CLATians" className="h-8 object-contain brightness-0 invert" />
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.8)' }}>Admin</span>
          </Link>
        </div>

        <nav className="flex-1 py-4 px-3 overflow-y-auto">
          <Link href="/admin" onClick={() => setSidebarOpen(false)} className={linkCls} style={linkStyle(pathname === '/admin')}>
            <span>📊</span> Dashboard
          </Link>

          {groups.map((g) => {
            const open = activeGroup?.key === g.key;
            return (
              <div key={g.key} className="mt-5">
                <Link
                  href={g.hub}
                  onClick={() => setSidebarOpen(false)}
                  className="flex items-center gap-2 px-3 mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: open || isActive(g.hub, true) ? 'white' : 'rgba(255,255,255,0.45)' }}
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ background: g.color }} />
                  {g.title}
                </Link>
                <div className="space-y-0.5">
                  {g.items.map((item) => {
                    if (item.external) {
                      return (
                        <a key={item.href} href={item.href} target="_blank" rel="noopener noreferrer" className={`${linkCls} hover:bg-white/10 hover:text-white`} style={linkStyle(false)}>
                          <span className="text-base">{item.icon}</span>
                          <span className="flex-1">{item.label}</span>
                          <span className="text-xs opacity-60">↗</span>
                        </a>
                      );
                    }
                    const on = isActive(item.href, item.exact);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`${linkCls} ${on ? '' : 'hover:bg-white/10 hover:text-white'}`}
                        style={linkStyle(on)}
                      >
                        <span className="text-base">{item.icon}</span>
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="mt-5">
            <Link href="/admin/setup" onClick={() => setSidebarOpen(false)} className={`${linkCls} ${isActive('/admin/setup') ? '' : 'hover:bg-white/10 hover:text-white'}`} style={linkStyle(isActive('/admin/setup'))}>
              <span>⚙️</span> Database Setup
            </Link>
          </div>
        </nav>

        <div className="px-3 py-3 border-t border-white/10 space-y-1">
          <Link href="/" target="_blank" className={`${linkCls} hover:bg-white/10 hover:text-white`} style={{ color: 'rgba(255,255,255,0.55)' }}>
            <span>🌐</span> View Website
          </Link>
          <button onClick={handleLogout} className={`${linkCls} w-full hover:bg-red-500/10`} style={{ color: '#FCA5A5' }}>
            <span>🚪</span> Logout
          </button>
        </div>
      </aside>

      {sidebarOpen && <div className="print:hidden fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <div className="flex-1 flex flex-col min-w-0 h-screen print:h-auto">
        <header className="print:hidden sticky top-0 z-30 bg-white border-b border-gray-200 flex items-center gap-3 px-4 h-14">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden w-9 h-9 flex items-center justify-center rounded-lg text-gray-700" aria-label="Menu">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          {activeGroup && (
            <Link href={activeGroup.hub} className="text-sm font-semibold text-gray-500 hover:text-gray-800">{activeGroup.title}</Link>
          )}
          <div className="flex-1" />
          <span className="hidden sm:inline text-xs font-semibold px-3 py-1 rounded-full" style={{ background: '#CAF4DE', color: '#0F7A4E' }}>● Live</span>
          <span className="text-sm font-semibold text-gray-700">CLATians Admin</span>
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-auto print:overflow-visible print:p-0">{children}</main>
      </div>
    </div>
  );
}
