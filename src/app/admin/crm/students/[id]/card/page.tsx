import Link from 'next/link';
import { notFound } from 'next/navigation';
import PrintButton from '@/components/crm/PrintButton';
import { requirePage } from '@/lib/auth';
import { fmtDate } from '@/lib/crm';
import { settingsOrDefault } from '@/lib/crmStore';
import { getStudent, listBatches } from '@/lib/studentStore';

export const dynamic = 'force-dynamic';

/** ID card, printed at real bank-card size. The photo is pasted on the box. */
export default async function CardPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePage('students');
  const [s, batches, inst] = await Promise.all([getStudent(Number((await params).id)), listBatches(), settingsOrDefault()]);
  if (!s) notFound();
  const rows: [string, string][] = [['Roll no.', s.roll], ['Batch', batches.find((b) => b.id === s.batch_id)?.name ?? ''], ['Birth date', s.dob ? fmtDate(s.dob) : ''], ['Parent', s.guardian_name], ['Phone', s.guardian_phone || s.phone]];
  return (
    <div>
      <div className="print:hidden flex items-center justify-between mb-6 max-w-xl"><Link href={`/admin/crm/students/${s.id}`} className="text-sm font-semibold text-gray-500 hover:text-[#0056D2]">← {s.name}</Link><PrintButton /></div>
      <article className="crm-sheet bg-white border border-gray-300 rounded-[3mm] overflow-hidden flex flex-col" style={{ width: '86mm', height: '54mm' }}>
        <header className="flex items-center gap-[2mm] px-[3mm] py-[1.5mm] text-white" style={{ background: '#0056D2' }}>
          <span className="bg-white rounded-[1mm] p-[0.6mm]"><img src="/logo.png" alt="" style={{ height: '6mm' }} /></span>
          <span className="min-w-0"><b className="block text-[11px] leading-tight">{inst.name}</b><span className="block text-[7px] leading-tight">Student identity card</span></span>
        </header>
        <div className="flex-1 min-h-0 flex gap-[3mm] px-[3mm] pt-[2mm]">
          <div className="shrink-0 border border-dashed border-gray-400 rounded-[1mm] flex items-center justify-center text-[8px] text-gray-400" style={{ width: '20mm', height: '25mm' }}>Photo</div>
          <div className="min-w-0 flex-1"><b className="block text-[12px] leading-tight truncate" style={{ color: '#07133B' }}>{s.name}</b>
            <table className="mt-[1mm] text-[8.5px] leading-[1.45]"><tbody>{rows.filter(([, v]) => v).map(([k, v]) => <tr key={k}><td className="pr-[2mm] text-gray-500 whitespace-nowrap">{k}</td><td className="font-semibold text-gray-900">{v}</td></tr>)}</tbody></table></div>
        </div>
        <footer className="px-[3mm] pb-[1.5mm] text-[6.5px] leading-tight text-gray-600">{inst.address} · {inst.phone}</footer>
      </article>
    </div>
  );
}
