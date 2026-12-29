import Link from 'next/link';
import { notFound } from 'next/navigation';
import PrintButton from '@/components/crm/PrintButton';
import SalarySlip from '@/components/crm/SalarySlip';
import { salarySlip } from '@/lib/accounts';
import { getSession, requirePage } from '@/lib/auth';
import { can } from '@/lib/access';
import { settingsOrDefault } from '@/lib/crmStore';
import { monthLabel } from '@/lib/office';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const who = await getSession(), d = who && can(who, 'accounts') ? await salarySlip(Number((await params).id)).catch(() => null) : null;
  return { title: d ? `Salary slip ${d.slip.name} ${monthLabel(d.entry.salary_month)}` : 'Salary slip' };
}

export default async function SalarySlipPage({ params }: Props) {
  await requirePage('accounts');
  const [d, s] = await Promise.all([salarySlip(Number((await params).id)), settingsOrDefault()]);
  if (!d) notFound();
  return (
    <div className="mx-auto max-w-[210mm]">
      <div className="print:hidden flex items-center justify-between mb-4"><Link href={`/admin/crm/salaries?month=${d.entry.salary_month}`} className="text-sm font-semibold text-gray-500 hover:text-[#0056D2]">← Salaries</Link><PrintButton /></div>
      <SalarySlip entry={d.entry} slip={d.slip} account={d.account} s={s} />
    </div>
  );
}
