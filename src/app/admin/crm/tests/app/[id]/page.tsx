import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader, StatCard } from '@/components/admin/AdminUI';
import PrintButton from '@/components/crm/PrintButton';
import { AppNotice } from '@/components/crm/ModeTabs';
import { can } from '@/lib/access';
import { requirePage } from '@/lib/auth';
import { fmtDate } from '@/lib/crm';
import { appConnected, appResults, appTests } from '@/lib/lmsStudents';
import { rankOf } from '@/lib/students';

export const dynamic = 'force-dynamic';

/** Results of a test taken in the app. Each student's best try counts. */
export default async function AppTestPage({ params }: { params: Promise<{ id: string }> }) {
  const who = await requirePage('students', 'classes');
  const { id } = await params, [tests, rows] = await Promise.all([appTests(), appResults(id)]);
  if (!tests || !rows) return <AppNotice connected={appConnected()} admin={who.admin} />;
  const t = tests.find((x) => x.id === id);
  if (!t) notFound();
  const profile = can(who, 'students');
  return (
    <div className="max-w-6xl">
      <Link href="/admin/crm/results?show=online" className="print:hidden text-xs font-semibold text-gray-500 hover:text-[#0056D2]">← Results</Link>
      <PageHeader title={t.name} subtitle={['Online test', t.course, `out of ${t.max}`].filter(Boolean).join(' · ')} actions={rows.length > 0 && <span className="print:hidden"><PrintButton /></span>} />
      {t.taken > 0 && <div className="grid grid-cols-3 gap-4 mb-4 max-w-2xl"><StatCard label="Took the test" value={t.taken} /><StatCard label="Highest" value={t.best} tone="#0F7A4E" /><StatCard label="Average" value={t.average} tone="#6D28D9" /></div>}
      <div className="bg-white rounded-2xl border border-[#E5E9F2] overflow-x-auto print:overflow-visible"><table className="w-full text-sm min-w-[640px] print:min-w-0">
        <thead><tr className="text-left text-xs text-gray-500 border-b border-gray-100">{['Rank', 'Student', 'Correct', 'Wrong', 'Skipped', 'Tries', 'Date', 'Marks'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-gray-50">
          {rows.length === 0 && <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-500">Nobody has taken this test yet.</td></tr>}
          {rows.map((r) => <tr key={r.id}><td className="px-4 py-3 font-bold text-[#0056D2]">{rankOf(r.total, rows)}</td><td className="px-4 font-semibold text-gray-900">{profile ? <Link className="hover:text-[#0056D2]" href={`/admin/crm/students/app/${r.id}`}>{r.name}</Link> : r.name}</td><td className="px-4">{r.correct}</td><td className="px-4">{r.wrong}</td><td className="px-4">{r.skipped}</td><td className="px-4">{r.tries}</td><td className="px-4 text-xs text-gray-600 whitespace-nowrap">{fmtDate(r.date)}</td><td className="px-4 font-bold">{r.total}</td></tr>)}
        </tbody></table></div>
      <p className="mt-3 text-xs text-gray-500">When a student took the test more than once, the best try is shown.</p>
    </div>
  );
}
