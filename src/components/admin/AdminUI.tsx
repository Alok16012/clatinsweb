import Link from 'next/link';
import type { ReactNode } from 'react';

/** Shared, hook-free building blocks for admin pages (usable in server components). */

export function PageHeader({ title, subtitle, eyebrow, actions }: { title: string; subtitle?: string; eyebrow?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
      <div>
        {eyebrow && <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#0056D2' }}>{eyebrow}</p>}
        <h1 className="text-2xl font-bold" style={{ color: '#07133B' }}>{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, href, tone = '#0056D2' }: { label: string; value: ReactNode; hint?: string; href?: string; tone?: string }) {
  const body = (
    <div className="bg-white rounded-xl p-4 border border-gray-100 h-full transition hover:shadow-md">
      <div className="text-xs font-medium text-gray-500">{label}</div>
      <div className="text-2xl font-bold mt-1" style={{ color: tone }}>{value}</div>
      {hint && <div className="text-[11px] text-gray-400 mt-0.5">{hint}</div>}
    </div>
  );
  return href ? <Link href={href} className="block">{body}</Link> : body;
}

export function Badge({ label, color, bg }: { label: string; color: string; bg: string }) {
  return <span className="inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap" style={{ color, background: bg }}>{label}</span>;
}

export function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
      <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between gap-3">
        <h2 className="font-semibold text-gray-900">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

export function HubLink({ href, icon, title, desc, count }: { href: string; icon: string; title: string; desc: string; count?: ReactNode }) {
  return (
    <Link href={href} className="group bg-white rounded-xl p-5 border border-gray-100 flex items-start gap-4 transition hover:shadow-md hover:border-[#B8D0FF]">
      <span className="w-11 h-11 rounded-lg flex items-center justify-center text-2xl flex-shrink-0" style={{ background: '#E7EEFF' }}>{icon}</span>
      <span className="flex-1 min-w-0">
        <span className="flex items-center justify-between gap-2">
          <span className="font-semibold text-gray-900 group-hover:text-[#0056D2]">{title}</span>
          {count !== undefined && <span className="text-sm font-bold" style={{ color: '#0056D2' }}>{count}</span>}
        </span>
        <span className="block text-xs text-gray-500 mt-0.5">{desc}</span>
      </span>
    </Link>
  );
}

export function DbNotice({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div className="mb-5 rounded-xl px-4 py-3 text-sm flex flex-col sm:flex-row sm:items-center gap-2 justify-between" style={{ background: '#FDF0DC', color: '#7A3A0C', border: '1px solid #F6DDB4' }}>
      <span>⚠️ {message}</span>
      <Link href="/admin/setup" className="font-semibold underline whitespace-nowrap">Open Database Setup →</Link>
    </div>
  );
}

export const btnPrimary = 'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#0056D2] hover:bg-[#0047B3] transition disabled:opacity-60';
export const btnSecondary = 'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-[#0056D2] bg-[#E7EEFF] hover:bg-[#DCE6FF] transition disabled:opacity-60';
export const btnGhost = 'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-600 hover:bg-gray-100 transition';
export const inputCls = 'w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#0056D2] focus:ring-2 focus:ring-[#B8D0FF]';
export const labelCls = 'block text-xs font-semibold text-gray-600 mb-1';
