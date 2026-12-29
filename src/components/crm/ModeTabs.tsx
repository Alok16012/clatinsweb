import Link from 'next/link';
import { Badge } from '@/components/admin/AdminUI';
import { MODES, type Mode } from '@/lib/students';

type Props = { value: Mode; counts?: Partial<Record<Mode, number>>; omit?: Mode[] } & ({ onChange: (m: Mode) => void; href?: never } | { href: (m: Mode) => string; onChange?: never });
/** All / Offline / Online, the same switch on every student screen. */
export default function ModeTabs({ value, counts, omit, onChange, href }: Props) {
  const cls = (on: boolean) => `px-4 py-2 rounded-lg text-sm font-semibold ${on ? 'bg-[#0056D2] text-white' : 'text-gray-700 hover:bg-[#F2F6FF]'}`;
  return (
    <div role="group" aria-label="Online or offline" className="print:hidden inline-flex gap-1 rounded-xl border border-[#E5E9F2] bg-white p-1">
      {MODES.filter((m) => !omit?.includes(m.value)).map((m) => {
        const on = m.value === value, text = <>{m.label}{counts?.[m.value] !== undefined && <span className={`ml-1.5 text-xs ${on ? 'text-white' : 'text-gray-500'}`}>{counts[m.value]}</span>}</>;
        return href ? <Link key={m.value} href={href(m.value)} aria-current={on ? 'page' : undefined} className={cls(on)}>{text}</Link> : <button key={m.value} type="button" aria-pressed={on} onClick={() => onChange!(m.value)} className={cls(on)}>{text}</button>;
      })}
    </div>
  );
}

export const ModeBadge = ({ online, offline }: { online: boolean; offline: boolean }) => (
  <span className="inline-flex gap-1">{offline && <Badge label="Offline" color="#07133B" bg="#EEF1F6" />}{online && <Badge label="Online" color="#6D28D9" bg="#EDE9FE" />}</span>
);

/** Shown when online records are missing. Only the admin is told what to set. */
export function AppNotice({ connected, admin }: { connected: boolean; admin: boolean }) {
  return <p className="mb-4 rounded-xl border border-[#E5E9F2] bg-white px-4 py-3 text-sm text-gray-700">{connected ? 'The app could not be reached just now, so online records are missing. Reload in a minute.' : admin ? <>Online students are not connected yet. Add <code className="font-mono text-xs">LMS_DATABASE_URL</code> in the hosting settings and they will appear here by themselves.</> : 'Online records are not connected yet.'}</p>;
}
