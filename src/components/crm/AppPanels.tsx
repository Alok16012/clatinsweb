import Link from 'next/link';
import { Panel } from '@/components/admin/AdminUI';
import { fmtDate, inr } from '@/lib/crm';
import type { AppRecord } from '@/lib/lmsStudents';

/** A student's live classes, tests and payments in the app. */
export default function AppPanels({ r, billing }: { r: AppRecord; billing: boolean }) {
  const none = (text: string) => <p className="px-5 py-6 text-sm text-gray-500 text-center">{text}</p>;
  return <>
    <Panel title="Online live classes" action={r.held > 0 && <span className="text-sm font-semibold text-gray-700">{r.attended} of {r.held} attended</span>}>
      {r.classes.length === 0 ? none('No live class held yet.') : <ul className="divide-y divide-gray-50">{r.classes.map((c) => <li key={c.id} className="px-5 py-2.5 flex items-center gap-3 text-sm"><span className="flex-1 min-w-0"><span className="block truncate text-gray-900">{c.title}</span><span className="text-xs text-gray-500">{fmtDate(c.date)}</span></span><b className="text-xs" style={{ color: c.present ? '#0F7A4E' : '#B42318' }}>{c.present ? 'Attended' : 'Missed'}</b></li>)}</ul>}
    </Panel>
    <Panel title="Online tests">
      {r.tests.length === 0 ? none('No online test taken yet.') : <ul className="divide-y divide-gray-50">{r.tests.map((t) => <li key={t.id}><Link href={`/admin/crm/tests/app/${t.id}`} className="px-5 py-3 flex items-center gap-3 text-sm hover:bg-gray-50"><span className="flex-1 min-w-0"><span className="block font-semibold text-gray-900 truncate">{t.name}</span><span className="text-xs text-gray-500">{fmtDate(t.date)}</span></span><b>{t.total}/{t.max}</b><span className="text-xs text-gray-500 w-20 text-right">Rank {t.rank} of {t.of}</span></Link></li>)}</ul>}
    </Panel>
    {billing && <Panel title="Paid in the app">
      {r.payments.length === 0 ? none('No payment in the app.') : <ul className="divide-y divide-gray-50">{r.payments.map((p, i) => <li key={i} className="px-5 py-3 flex items-center gap-3 text-sm"><span className="flex-1 min-w-0"><span className="block truncate text-gray-900">{p.course || 'Course'}</span><span className="text-xs text-gray-500">{[fmtDate(p.date), p.method, p.invoice].filter(Boolean).join(' · ')}</span></span><b>{inr(p.amount)}</b></li>)}</ul>}
    </Panel>}
  </>;
}
