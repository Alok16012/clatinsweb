import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { btnPrimary, PageHeader, Panel, StatCard } from '@/components/admin/AdminUI';
import AppPanels from '@/components/crm/AppPanels';
import { AppNotice, ModeBadge } from '@/components/crm/ModeTabs';
import { can } from '@/lib/access';
import { requirePage } from '@/lib/auth';
import { fmtDate, inr } from '@/lib/crm';
import { appConnected, appRecord } from '@/lib/lmsStudents';
import { everyone } from '@/lib/people';
import { listBatches, listStudents } from '@/lib/studentStore';

export const dynamic = 'force-dynamic';

/** A student who is only in the app. Someone who is also in the office register has one page there. */
export default async function AppStudentPage({ params }: { params: Promise<{ id: string }> }) {
  const who = await requirePage('students');
  const { id } = await params;
  const { people, app } = await everyone(...await Promise.all([listStudents(), listBatches()]));
  if (!app) return <AppNotice connected={appConnected()} admin={who.admin} />;
  const s = people.find((p) => p.app_id === id);
  if (!s) notFound();
  if (s.id) redirect(`/admin/crm/students/${s.id}`);
  const r = await appRecord(id), billing = can(who, 'billing');
  const info: [string, string][] = [['Email', s.email], ['Phone', s.phone], ['Course / batch', s.batches.join(', ')], ['Joined', fmtDate(s.joined)]];
  return (
    <div className="max-w-6xl">
      <Link href="/admin/crm/students" className="text-xs font-semibold text-gray-500 hover:text-[#0056D2]">← Students</Link>
      <PageHeader title={s.name} subtitle="Joined through the app" actions={<Link href={`/admin/crm/students?app=${encodeURIComponent(id)}`} className={btnPrimary}>Give a roll number</Link>} />
      <div className="mb-5"><ModeBadge {...s} /></div>
      {!r ? <AppNotice connected admin={who.admin} /> : <>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard label="Live classes attended" value={r.held ? `${Math.round((r.attended / r.held) * 100)}%` : '—'} hint={r.held ? `${r.attended} of ${r.held}` : undefined} />
          <StatCard label="Online tests taken" value={r.tests.length} />
          {billing && <StatCard label="Paid in the app" value={inr(r.payments.reduce((n, p) => n + p.amount, 0))} tone="#0F7A4E" />}
        </div>
        <div className="grid lg:grid-cols-2 gap-4 items-start">
          <Panel title="Details"><dl className="px-5 py-3 text-sm divide-y divide-gray-50">{info.filter(([, v]) => v).map(([k, v]) => <div key={k} className="py-2 flex gap-4"><dt className="w-32 shrink-0 text-gray-500">{k}</dt><dd className="text-gray-900 min-w-0 break-words">{v}</dd></div>)}</dl></Panel>
          <AppPanels r={r} billing={billing} />
        </div>
      </>}
    </div>
  );
}
